import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { StoreService } from "../data/store.service";
import { AccountLoginDto } from "./dto/account-login.dto";
import { AccountRegisterDto } from "./dto/account-register.dto";
import { AdminBroadcastMessageDto } from "./dto/admin-broadcast-message.dto";
import { AdminUpdateActivityDto } from "./dto/admin-update-activity.dto";
import { AdminUpdateUserDto } from "./dto/admin-update-user.dto";
import { ProfileUpdateDto } from "./dto/profile-update.dto";
import { WechatLoginDto } from "./dto/wechat-login.dto";

@Injectable()
export class AuthService {
    constructor(
        private readonly storeService: StoreService,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService
    ) { }

    private seedsInitialized = false;
    private readonly officialPublisherSeeds = [
        { account: "real_news", openId: "wx-real-news", name: "华中科技大学新闻学院" },
        { account: "real_ideal", openId: "wx-real-ideal", name: "华中大理想青年" },
        { account: "real_ai", openId: "wx-real-ai", name: "HUST人工智能与自动化学院" },
        { account: "real_union", openId: "wx-real-union", name: "华中科技大学学生会" },
        { account: "real_admission", openId: "wx-real-admission", name: "华中科技大学招生办公室" },
        { account: "real_aesthetic", openId: "wx-real-aesthetic", name: "华中大美育" }
    ] as const;

    async loginWithWechat(dto: WechatLoginDto) {
        const openId = await this.resolveWechatOpenId(dto.code);
        const state = this.storeService.getState();
        let user = state.users.find((item) => item.openId === openId);

        if (!user) {
            user = {
                id: randomUUID(),
                openId,
                name: dto.nickName ?? "微信用户",
                avatar: dto.avatar ?? "",
                role: "user",
                points: 0,
                level: 1,
                bio: "",
                tagline: "",
                followers: 0,
                following: 0,
                followingOrganizationIds: []
            };
            this.storeService.mutate((draft) => {
                draft.users.push(user!);
            });
        }

        this.ensureUserDefaults(user);

        return this.signTokens(user.id, user.openId ?? `wx-${user.id}`, user.role, this.toProfile(user));
    }

    private async resolveWechatOpenId(code: string): Promise<string> {
        const trimmedCode = code.trim();
        if (!trimmedCode) {
            throw new BadRequestException("缺少微信登录凭证 code");
        }

        const appId = (this.configService.get<string>("wechat.appId") ?? "").trim();
        const secret = (this.configService.get<string>("wechat.secret") ?? "").trim();
        const allowMock = this.configService.get<boolean>("wechat.allowMockLogin") ?? false;
        const hasRealWechatCreds =
            /^wx[a-f0-9]{16}$/i.test(appId) && Boolean(secret) && !/^(dev|test|placeholder)/i.test(secret);

        if (hasRealWechatCreds) {
            const query = new URLSearchParams({
                appid: appId,
                secret,
                js_code: trimmedCode,
                grant_type: "authorization_code"
            });
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 6000);
            try {
                const response = await fetch(`https://api.weixin.qq.com/sns/jscode2session?${query.toString()}`, {
                    signal: controller.signal
                });
                if (!response.ok) {
                    throw new UnauthorizedException("微信登录校验失败");
                }
                const data = (await response.json()) as { openid?: string; errcode?: number; errmsg?: string };
                if (data.errcode || !data.openid) {
                    throw new UnauthorizedException(data.errmsg ? `微信登录失败: ${data.errmsg}` : "无效的微信登录凭证");
                }
                return data.openid;
            } catch (error) {
                if (error instanceof UnauthorizedException) throw error;
                throw new UnauthorizedException("微信登录服务暂时不可用");
            } finally {
                clearTimeout(timer);
            }
        }

        if (!allowMock) {
            throw new UnauthorizedException("服务端未配置有效的微信小程序 AppID/Secret");
        }

        return `wx-${trimmedCode}`;
    }

    registerWithAccount(dto: AccountRegisterDto) {
        this.ensureAccountSeeds();
        const state = this.storeService.getState();
        const account = dto.account.trim().toLowerCase();

        if (state.users.some((item) => (item.account ?? "").toLowerCase() === account)) {
            throw new BadRequestException("账号已存在");
        }

        const user = {
            id: randomUUID(),
            account,
            passwordHash: this.hashPassword(dto.password),
            openId: `account-${account}`,
            name: dto.nickName.trim(),
            avatar: "",
            role: "user" as const,
            points: 0,
            level: 1,
            bio: "",
            tagline: "",
            followers: 0,
            following: 0,
            followingOrganizationIds: []
        };

        this.storeService.mutate((draft) => {
            draft.users.push(user);
        });

        return this.signTokens(user.id, user.openId, user.role, this.toProfile(user));
    }

    loginWithAccount(dto: AccountLoginDto) {
        this.ensureAccountSeeds();
        const state = this.storeService.getState();
        const account = dto.account.trim().toLowerCase();
        const user = state.users.find((item) => (item.account ?? "").toLowerCase() === account);

        if (!user || !user.passwordHash || !this.verifyPassword(dto.password, user.passwordHash)) {
            throw new UnauthorizedException("账号或密码错误");
        }

        if (!user.passwordHash.startsWith("scrypt:")) {
            const upgradedHash = this.hashPassword(dto.password);
            this.storeService.mutate((draft) => {
                const target = draft.users.find((item) => item.id === user.id);
                if (target) {
                    target.passwordHash = upgradedHash;
                }
            });
        }

        this.ensureUserDefaults(user);
        return this.signTokens(user.id, user.openId ?? `account-${account}`, user.role, this.toProfile(user));
    }

    refreshToken(token: string) {
        try {
            const tokenHash = this.hashToken(token);
            const state = this.storeService.getState();
            const nowSec = Math.floor(Date.now() / 1000);
            const isRevoked = (state.revokedRefreshTokens ?? []).some(
                (item) => item.tokenHash === tokenHash && item.exp > nowSec
            );
            if (isRevoked) {
                throw new UnauthorizedException("Refresh token revoked");
            }

            const payload = this.jwtService.verify<{ sub: string; openId: string; role: string }>(token, {
                secret: this.configService.get<string>("jwt.refreshSecret") ?? "refresh-secret"
            });
            const user = state.users.find((item) => item.id === payload.sub);
            if (!user) {
                throw new UnauthorizedException("User not found");
            }
            this.ensureUserDefaults(user);
            return this.signTokens(user.id, user.openId ?? `wx-${user.id}`, user.role, this.toProfile(user));
        } catch {
            throw new UnauthorizedException("Invalid refresh token");
        }
    }

    logout(refreshToken?: string) {
        if (refreshToken && refreshToken.trim()) {
            const cleanToken = refreshToken.trim();
            const nowSec = Math.floor(Date.now() / 1000);
            let exp = nowSec + 7 * 24 * 3600;
            try {
                const payload = this.jwtService.verify<{ exp?: number }>(cleanToken, {
                    secret: this.configService.get<string>("jwt.refreshSecret") ?? "refresh-secret"
                });
                if (typeof payload.exp === "number") {
                    exp = payload.exp;
                }
            } catch {
                // Still revoke the raw token hash briefly even if malformed/expired
            }
            const tokenHash = this.hashToken(cleanToken);
            this.storeService.mutate((draft) => {
                const active = (draft.revokedRefreshTokens ?? []).filter((item) => item.exp > nowSec);
                if (!active.some((item) => item.tokenHash === tokenHash)) {
                    active.push({ tokenHash, exp });
                }
                draft.revokedRefreshTokens = active;
            });
        }
        return { success: true };
    }

    getMe(userId: string) {
        this.ensureAccountSeeds();
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }
        this.ensureUserDefaults(user);
        return this.toProfile(user);
    }

    updateProfile(userId: string, dto: ProfileUpdateDto) {
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }
        this.ensureUserDefaults(user);

        const nextName = dto.name?.trim() || user.name;
        const nextAvatar = dto.avatar?.trim() ?? user.avatar;
        const nextBio = dto.bio?.trim() ?? (user.bio ?? "");
        const nextTagline = dto.tagline?.trim() ?? (user.tagline ?? "");

        if (user.role === "org_admin") {
            const requestId = `pcr-${Date.now()}`;
            this.storeService.mutate((draft) => {
                draft.profileChangeRequests = draft.profileChangeRequests ?? [];
                draft.profileChangeRequests.push({
                    id: requestId,
                    userId,
                    oldName: user.name,
                    newName: nextName,
                    oldAvatar: user.avatar,
                    newAvatar: nextAvatar,
                    oldBio: user.bio ?? "",
                    newBio: nextBio,
                    oldTagline: user.tagline ?? "",
                    newTagline: nextTagline,
                    status: "pending",
                    createdAt: new Date().toISOString()
                });
            });

            return { status: "pending", message: "官方账号资料变更已提交审核" };
        }

        this.storeService.mutate((draft) => {
            const target = draft.users.find((item) => item.id === userId);
            if (target) {
                target.name = nextName;
                target.avatar = nextAvatar;
                target.bio = nextBio;
                target.tagline = nextTagline;
            }
        });

        return {
            status: "applied",
            profile: this.getMe(userId)
        };
    }

    getMyProfileChangeRequests(userId: string) {
        const state = this.storeService.getState();
        return (state.profileChangeRequests ?? [])
            .filter((item) => item.userId === userId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    getAdminProfileChangeRequests(operatorId: string) {
        const operator = this.requireAdmin(operatorId);
        const state = this.storeService.getState();
        return (state.profileChangeRequests ?? [])
            .slice()
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((item) => ({
                ...item,
                operatorRole: operator.role
            }));
    }

    reviewProfileChangeRequest(operatorId: string, requestId: string, approved: boolean, reason?: string) {
        const operator = this.requireAdmin(operatorId);
        const state = this.storeService.getState();
        const request = (state.profileChangeRequests ?? []).find((item) => item.id === requestId);
        if (!request) {
            throw new NotFoundException("资料变更申请不存在");
        }
        if (request.status !== "pending") {
            throw new BadRequestException("该申请已处理");
        }

        const now = new Date().toISOString();
        this.storeService.mutate((draft) => {
            draft.profileChangeRequests = draft.profileChangeRequests ?? [];
            const targetRequest = draft.profileChangeRequests.find((item) => item.id === requestId);
            if (!targetRequest) {
                return;
            }

            targetRequest.status = approved ? "approved" : "rejected";
            targetRequest.reason = reason?.trim() || undefined;
            targetRequest.reviewedAt = now;
            targetRequest.reviewerId = operator.id;

            if (approved) {
                const user = draft.users.find((item) => item.id === targetRequest.userId);
                if (user) {
                    user.name = targetRequest.newName;
                    user.avatar = targetRequest.newAvatar;
                    user.bio = targetRequest.newBio;
                    user.tagline = targetRequest.newTagline;
                }
            }

            draft.messages.push({
                id: `msg-${Date.now()}`,
                userId: targetRequest.userId,
                type: "system",
                title: approved ? "官方资料修改已通过" : "官方资料修改被驳回",
                content: approved
                    ? `你提交的资料修改申请已通过，当前昵称为“${targetRequest.newName}”。`
                    : `你提交的资料修改申请被驳回。${reason ? `原因：${reason}` : "请调整后重提。"}`,
                time: now,
                read: false
            });
        });

        return {
            id: requestId,
            approved,
            reviewer: operator.id,
            reason: reason?.trim() || undefined
        };
    }

    followOrganization(userId: string, organizationId: string) {
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }
        this.ensureUserDefaults(user);

        const org = state.organizations.find((item) => item.id === organizationId);
        if (!org) {
            throw new NotFoundException("组织不存在");
        }

        if (!user.followingOrganizationIds.includes(organizationId)) {
            this.storeService.mutate((draft) => {
                const target = draft.users.find((item) => item.id === userId);
                if (!target) return;
                if (!target.followingOrganizationIds.includes(organizationId)) {
                    target.followingOrganizationIds.push(organizationId);
                    target.following = target.followingOrganizationIds.length;
                }
            });
        }

        return { organizationId, followed: true };
    }

    unfollowOrganization(userId: string, organizationId: string) {
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }
        this.ensureUserDefaults(user);

        this.storeService.mutate((draft) => {
            const target = draft.users.find((item) => item.id === userId);
            if (!target) return;
            target.followingOrganizationIds = target.followingOrganizationIds.filter((item) => item !== organizationId);
            target.following = target.followingOrganizationIds.length;
        });

        return { organizationId, followed: false };
    }

    redeemReward(userId: string, rewardId: string, rewardName: string, cost: number) {
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }
        this.ensureUserDefaults(user);

        if (user.points < cost) {
            throw new BadRequestException("积分不足，无法兑换");
        }

        const now = new Date().toISOString();
        this.storeService.mutate((draft) => {
            const target = draft.users.find((item) => item.id === userId);
            if (!target) return;
            target.points = Math.max(0, target.points - cost);
            target.level = this.resolveLevel(target.points);
            draft.messages.push({
                id: `msg-${Date.now()}`,
                userId,
                type: "system",
                title: "权益兑换成功",
                content: `你已成功兑换“${rewardName}”，扣除 ${cost} 积分。`,
                time: now,
                read: false
            });
        });

        return { rewardId, rewardName, cost, success: true, profile: this.getMe(userId) };
    }

    createSupportTicket(userId: string, category: "chat" | "bug" | "suggestion" | "account" | "report", content?: string) {
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }

        const categoryTextMap: Record<string, string> = {
            chat: "在线客服",
            bug: "提交 BUG",
            suggestion: "功能建议",
            account: "账号问题",
            report: "投诉与举报"
        };

        const ticketId = `ticket-${Date.now()}`;
        const now = new Date().toISOString();
        const title = `反馈已受理：${categoryTextMap[category] ?? "问题反馈"}`;
        const detail = (content || "").trim();

        this.storeService.mutate((draft) => {
            draft.messages.push({
                id: `msg-${Date.now()}`,
                userId,
                type: "system",
                title,
                content: detail ? `工单 ${ticketId} 已创建，内容：${detail}` : `工单 ${ticketId} 已创建，客服将尽快处理。`,
                time: now,
                read: false
            });
        });

        return { ticketId, category, status: "created" };
    }

    getGrowthRules() {
        return [
            { action: "每日登录", points: 5, note: "每日上限1次" },
            { action: "报名并签到活动", points: 20, note: "每场活动1次" },
            { action: "提交活动评价", points: 10, note: "每场活动1次" },
            { action: "发布活动通过审核", points: 50, note: "官方自审通过同样生效" },
            { action: "活动高质量反馈", points: 30, note: "按运营规则发放" },
            { action: "违规被驳回", points: -40, note: "严重违规会叠加扣分" }
        ];
    }

    getAdminSnapshot(operatorId: string) {
        const operator = this.requireAdmin(operatorId);
        const state = this.storeService.getState();
        const profileChangeRequests = state.profileChangeRequests ?? [];

        const users = state.users.map((user) => ({
            ...this.toProfile(user),
            account: user.account,
            hasPassword: Boolean(user.passwordHash),
            openId: user.openId
        }));

        const activities = state.activities.map((activity) => {
            const organizer = state.users.find((item) => item.id === activity.organizerId);
            const organization = state.organizations.find((item) => item.id === activity.organizationId);
            return {
                ...activity,
                organizerName: organizer?.name ?? "未知发起人",
                organizationName: organization?.name ?? "未知组织"
            };
        });

        const messages = state.messages.map((message) => {
            const user = state.users.find((item) => item.id === message.userId);
            return {
                ...message,
                userName: user?.name ?? "未知用户"
            };
        });

        const publishes = state.publishes.map((publish) => {
            const user = state.users.find((item) => item.id === publish.userId);
            const activity = state.activities.find((item) => item.id === publish.activityId);
            return {
                ...publish,
                userName: user?.name ?? "未知用户",
                activityTitle: activity?.title ?? "未知活动"
            };
        });

        const registrations = state.registrations.map((registration) => {
            const user = state.users.find((item) => item.id === registration.userId);
            const activity = state.activities.find((item) => item.id === registration.activityId);
            return {
                ...registration,
                userName: user?.name ?? "未知用户",
                activityTitle: activity?.title ?? "未知活动"
            };
        });

        const favorites = state.favorites.map((favorite) => {
            const user = state.users.find((item) => item.id === favorite.userId);
            const activity = state.activities.find((item) => item.id === favorite.activityId);
            return {
                ...favorite,
                userName: user?.name ?? "未知用户",
                activityTitle: activity?.title ?? "未知活动"
            };
        });

        const reviews = state.reviews.map((review) => {
            const user = state.users.find((item) => item.id === review.userId);
            const activity = state.activities.find((item) => item.id === review.activityId);
            return {
                ...review,
                userName: user?.name ?? "未知用户",
                activityTitle: activity?.title ?? "未知活动"
            };
        });

        return {
            operator: {
                id: operator.id,
                name: operator.name,
                role: operator.role
            },
            metrics: {
                users: users.length,
                organizations: state.organizations.length,
                activities: state.activities.length,
                messages: state.messages.length,
                publishes: state.publishes.length,
                reviewTasks: state.reviewTasks.length,
                registrations: state.registrations.length,
                favorites: state.favorites.length,
                reviews: state.reviews.length,
                profileChangeRequests: profileChangeRequests.length
            },
            users,
            organizations: state.organizations,
            activities,
            messages,
            publishes,
            reviewTasks: state.reviewTasks,
            registrations,
            favorites,
            reviews,
            profileChangeRequests
        };
    }

    adminUpdateUser(operatorId: string, targetUserId: string, dto: AdminUpdateUserDto) {
        this.requireAdmin(operatorId);

        let updatedProfile: ReturnType<AuthService["toProfile"]> | null = null;
        this.storeService.mutate((draft) => {
            const target = draft.users.find((item) => item.id === targetUserId);
            if (!target) {
                return;
            }

            if (dto.account !== undefined) target.account = dto.account.trim().toLowerCase();
            if (dto.name !== undefined) target.name = dto.name.trim();
            if (dto.avatar !== undefined) target.avatar = dto.avatar.trim();
            if (dto.bio !== undefined) target.bio = dto.bio.trim();
            if (dto.tagline !== undefined) target.tagline = dto.tagline.trim();
            if (dto.role !== undefined) target.role = dto.role;
            if (dto.points !== undefined) target.points = dto.points;
            if (dto.followers !== undefined) target.followers = dto.followers;
            if (dto.following !== undefined) target.following = dto.following;
            if (dto.followingOrganizationIds !== undefined) {
                target.followingOrganizationIds = dto.followingOrganizationIds.map((item) => item.trim()).filter(Boolean);
            }

            if (dto.level !== undefined) {
                target.level = dto.level;
            } else if (dto.points !== undefined) {
                target.level = this.resolveLevel(target.points);
            }

            if (dto.followingOrganizationIds !== undefined && dto.following === undefined) {
                target.following = target.followingOrganizationIds.length;
            }

            this.ensureUserDefaults(target);
            updatedProfile = this.toProfile(target);
        });

        if (!updatedProfile) {
            throw new NotFoundException("用户不存在");
        }

        return { success: true, profile: updatedProfile };
    }

    adminResetUserPassword(operatorId: string, targetUserId: string, nextPassword?: string) {
        this.requireAdmin(operatorId);

        let updated = false;
        const password = (nextPassword ?? "123456").trim();

        this.storeService.mutate((draft) => {
            const target = draft.users.find((item) => item.id === targetUserId);
            if (!target) {
                return;
            }
            target.passwordHash = this.hashPassword(password);
            target.account = target.account ?? `user_${target.id.slice(0, 6)}`;
            updated = true;
        });

        if (!updated) {
            throw new NotFoundException("用户不存在");
        }

        return { success: true, password: nextPassword ? "custom" : "123456" };
    }

    adminDeleteUser(operatorId: string, targetUserId: string) {
        this.requireAdmin(operatorId);

        if (targetUserId === operatorId) {
            throw new BadRequestException("不能删除当前登录账号");
        }

        let removed = false;
        this.storeService.mutate((draft) => {
            const before = draft.users.length;
            draft.users = draft.users.filter((item) => item.id !== targetUserId);
            removed = draft.users.length !== before;

            if (!removed) {
                return;
            }

            draft.registrations = draft.registrations.filter((item) => item.userId !== targetUserId);
            draft.favorites = draft.favorites.filter((item) => item.userId !== targetUserId);
            draft.reviews = draft.reviews.filter((item) => item.userId !== targetUserId);
            draft.publishes = draft.publishes.filter((item) => item.userId !== targetUserId);
            draft.messages = draft.messages.filter((item) => item.userId !== targetUserId);
            draft.profileChangeRequests = draft.profileChangeRequests.filter((item) => item.userId !== targetUserId);
        });

        if (!removed) {
            throw new NotFoundException("用户不存在");
        }

        return { success: true, userId: targetUserId };
    }

    adminUpdateActivity(operatorId: string, activityId: string, dto: AdminUpdateActivityDto) {
        this.requireAdmin(operatorId);

        let found = false;
        let nextStatus: "published" | "pending" | "rejected" | undefined;

        this.storeService.mutate((draft) => {
            const target = draft.activities.find((item) => item.id === activityId);
            if (!target) {
                return;
            }
            found = true;

            if (dto.title !== undefined) target.title = dto.title.trim();
            if (dto.cover !== undefined) target.cover = dto.cover.trim();
            if (dto.category !== undefined) target.category = dto.category.trim();
            if (dto.location !== undefined) target.location = dto.location.trim();
            if (dto.date !== undefined) target.date = dto.date.trim();
            if (dto.time !== undefined) target.time = dto.time.trim();
            if (dto.description !== undefined) target.description = dto.description.trim();
            if (dto.estimatedDuration !== undefined) target.estimatedDuration = dto.estimatedDuration.trim();
            if (dto.tags !== undefined) target.tags = dto.tags.map((item) => item.trim()).filter(Boolean);
            if (dto.timeline !== undefined) {
                target.timeline = dto.timeline
                    .filter((item) => item && typeof item.time === "string" && typeof item.content === "string")
                    .map((item) => ({ time: item.time.trim(), content: item.content.trim() }))
                    .filter((item) => item.time || item.content);
            }
            if (dto.rules !== undefined) target.rules = dto.rules.map((item) => item.trim()).filter(Boolean);
            if (dto.latitude !== undefined) target.latitude = dto.latitude;
            if (dto.longitude !== undefined) target.longitude = dto.longitude;
            if (dto.participants !== undefined) target.participants = dto.participants;
            if (dto.maxParticipants !== undefined) target.maxParticipants = dto.maxParticipants;
            if (dto.status !== undefined) {
                target.status = dto.status;
                nextStatus = dto.status;
            }

            if (nextStatus) {
                const publish = draft.publishes.find((item) => item.activityId === activityId);
                if (publish) {
                    publish.status = nextStatus === "published" ? "approved" : nextStatus;
                }
            }
        });

        if (!found) {
            throw new NotFoundException("活动不存在");
        }

        return { success: true, activityId, status: nextStatus };
    }

    adminDeleteActivity(operatorId: string, activityId: string) {
        this.requireAdmin(operatorId);

        let removed = false;
        this.storeService.mutate((draft) => {
            const before = draft.activities.length;
            draft.activities = draft.activities.filter((item) => item.id !== activityId);
            removed = draft.activities.length !== before;

            if (!removed) {
                return;
            }

            draft.registrations = draft.registrations.filter((item) => item.activityId !== activityId);
            draft.favorites = draft.favorites.filter((item) => item.activityId !== activityId);
            draft.reviews = draft.reviews.filter((item) => item.activityId !== activityId);
            draft.publishes = draft.publishes.filter((item) => item.activityId !== activityId);
            draft.reviewTasks = draft.reviewTasks.filter((item) => item.activityId !== activityId);
            draft.messages = draft.messages.filter((item) => item.activityId !== activityId);
        });

        if (!removed) {
            throw new NotFoundException("活动不存在");
        }

        return { success: true, activityId };
    }

    adminDeleteMessage(operatorId: string, messageId: string) {
        this.requireAdmin(operatorId);

        let removed = false;
        this.storeService.mutate((draft) => {
            const before = draft.messages.length;
            draft.messages = draft.messages.filter((item) => item.id !== messageId);
            removed = draft.messages.length !== before;
        });

        if (!removed) {
            throw new NotFoundException("消息不存在");
        }

        return { success: true, messageId };
    }

    adminBroadcastMessage(operatorId: string, dto: AdminBroadcastMessageDto) {
        this.requireAdmin(operatorId);
        const state = this.storeService.getState();
        const now = new Date().toISOString();
        const targetUserIds = dto.userId
            ? [dto.userId]
            : state.users.map((item) => item.id);

        this.storeService.mutate((draft) => {
            targetUserIds.forEach((userId, index) => {
                draft.messages.push({
                    id: `msg-admin-${Date.now()}-${index}`,
                    userId,
                    type: dto.type ?? "system",
                    title: dto.title.trim(),
                    content: dto.content.trim(),
                    time: now,
                    read: false,
                    activityId: dto.activityId
                });
            });
        });

        return { success: true, receivers: targetUserIds.length };
    }

    private signTokens(userId: string, openId: string, role: string, profile?: Record<string, unknown>) {
        const payload = { sub: userId, openId, role };
        const accessToken = this.jwtService.sign(payload, {
            secret: this.configService.get<string>("jwt.accessSecret") ?? "access-secret",
            expiresIn: this.configService.get<string>("jwt.accessExpires") ?? "2h"
        });
        const refreshToken = this.jwtService.sign(payload, {
            secret: this.configService.get<string>("jwt.refreshSecret") ?? "refresh-secret",
            expiresIn: this.configService.get<string>("jwt.refreshExpires") ?? "7d"
        });

        return {
            accessToken,
            refreshToken,
            profile
        };
    }

    private hashToken(token: string) {
        return createHash("sha256").update(token).digest("hex");
    }

    private hashPassword(password: string) {
        const salt = randomBytes(16).toString("hex");
        const derived = scryptSync(password.trim(), salt, 32).toString("hex");
        return `scrypt:${salt}:${derived}`;
    }

    private verifyPassword(password: string, storedHash: string): boolean {
        const trimmed = password.trim();
        if (storedHash.startsWith("scrypt:")) {
            const parts = storedHash.split(":");
            if (parts.length !== 3) return false;
            const [, salt, expectedHex] = parts;
            const expected = Buffer.from(expectedHex, "hex");
            const actual = scryptSync(trimmed, salt, expected.length);
            return actual.length === expected.length && timingSafeEqual(actual, expected);
        }

        const legacyHex = createHash("sha256").update(trimmed).digest("hex");
        const expected = Buffer.from(storedHash, "utf-8");
        const actual = Buffer.from(legacyHex, "utf-8");
        return expected.length === actual.length && timingSafeEqual(actual, expected);
    }

    private ensureAccountSeeds() {
        if (this.seedsInitialized) return;
        this.seedsInitialized = true;

        const isProd = (this.configService.get<string>("app.env") ?? "development") === "production";
        const adminSeedPassword = process.env.ADMIN_SEED_PASSWORD ?? (isProd ? "" : "123456");
        const officialSeedPassword = process.env.OFFICIAL_SEED_PASSWORD ?? (isProd ? "" : "000000");
        if (!adminSeedPassword && !officialSeedPassword) {
            return;
        }

        const state = this.storeService.getState();
        const needsAdmin = Boolean(
            adminSeedPassword && !state.users.some((item) => (item.account ?? "").toLowerCase() === "ecan")
        );
        const needsOfficial = Boolean(
            officialSeedPassword &&
            this.officialPublisherSeeds.some((seed) => {
                const existing = state.users.find(
                    (item) =>
                        (item.account ?? "").toLowerCase() === seed.account.toLowerCase() ||
                        (item.name === seed.name && item.role === "org_admin")
                );
                return !existing || !existing.passwordHash || !existing.account;
            })
        );

        if (!needsAdmin && !needsOfficial) {
            return;
        }

        this.storeService.mutate((draft) => {
            if (adminSeedPassword) {
                const admin = draft.users.find((item) => (item.account ?? "").toLowerCase() === "ecan");
                if (!admin) {
                    draft.users.push({
                        id: randomUUID(),
                        openId: "wx-admin-seed",
                        account: "Ecan",
                        passwordHash: this.hashPassword(adminSeedPassword),
                        name: "平台管理员",
                        avatar: "",
                        role: "super_admin",
                        points: 100,
                        level: 1,
                        bio: "",
                        tagline: "",
                        followers: 0,
                        following: 0,
                        followingOrganizationIds: []
                    });
                }
            }

            if (officialSeedPassword) {
                for (const seed of this.officialPublisherSeeds) {
                    let user = draft.users.find((item) => (item.account ?? "").toLowerCase() === seed.account.toLowerCase());
                    if (!user) {
                        user = draft.users.find((item) => item.name === seed.name && item.role === "org_admin");
                    }

                    if (user) {
                        user.account = seed.account;
                        user.openId = user.openId ?? seed.openId;
                        if (!user.passwordHash) {
                            user.passwordHash = this.hashPassword(officialSeedPassword);
                        }
                        user.role = "org_admin";
                        user.avatar = user.avatar ?? "";
                        user.points = user.points ?? 0;
                        user.level = user.level ?? 1;
                        user.bio = user.bio ?? "";
                        user.tagline = user.tagline ?? "";
                        user.followers = user.followers ?? 0;
                        user.following = user.following ?? 0;
                        user.followingOrganizationIds = user.followingOrganizationIds ?? [];
                        continue;
                    }

                    draft.users.push({
                        id: randomUUID(),
                        openId: seed.openId,
                        account: seed.account,
                        passwordHash: this.hashPassword(officialSeedPassword),
                        name: seed.name,
                        avatar: "",
                        role: "org_admin",
                        points: 0,
                        level: 1,
                        bio: "",
                        tagline: "",
                        followers: 0,
                        following: 0,
                        followingOrganizationIds: []
                    });
                }
            }
        });
    }

    private requireAdmin(userId: string) {
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }
        if (!["super_admin", "reviewer"].includes(user.role)) {
            throw new ForbiddenException("无权执行该操作");
        }
        return user;
    }

    private ensureUserDefaults(user: {
        points: number;
        level?: number;
        bio?: string;
        tagline?: string;
        followers?: number;
        following?: number;
        followingOrganizationIds?: string[];
    }) {
        user.level = user.level ?? this.resolveLevel(user.points);
        user.bio = user.bio ?? "";
        user.tagline = user.tagline ?? "";
        user.followers = user.followers ?? 0;
        user.followingOrganizationIds = user.followingOrganizationIds ?? [];
        user.following = user.following ?? user.followingOrganizationIds.length;
    }

    private resolveLevel(points: number) {
        if (points < 300) return 1;
        if (points < 900) return 2;
        if (points < 2000) return 3;
        if (points < 3600) return 4;
        if (points < 5600) return 5;
        return 6;
    }

    private toProfile(user: {
        id: string;
        account?: string;
        openId?: string;
        name: string;
        avatar: string;
        role: string;
        points: number;
        level?: number;
        bio?: string;
        tagline?: string;
        followers?: number;
        following?: number;
        followingOrganizationIds?: string[];
    }) {
        this.ensureUserDefaults(user);
        return {
            id: user.id,
            account: user.account,
            openId: user.openId,
            name: user.name,
            avatar: user.avatar,
            role: user.role,
            points: user.points,
            level: user.level,
            bio: user.bio,
            tagline: user.tagline,
            followers: user.followers,
            following: user.following,
            followingOrganizations: user.followingOrganizationIds
        };
    }
}
