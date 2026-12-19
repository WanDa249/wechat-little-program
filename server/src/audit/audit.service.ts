import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { StoreService } from "../data/store.service";

@Injectable()
export class AuditService {
    constructor(private readonly storeService: StoreService) { }

    pendingTasks(reviewerId: string) {
        this.requireReviewer(reviewerId);
        const state = this.storeService.getState();
        return state.reviewTasks.filter((item) => item.status === "pending").map((task) => {
            const activity = state.activities.find((item) => item.id === task.activityId);
            const submitter = state.users.find((item) => item.id === task.submitterId);
            const targetOrg = state.organizations.find((item) => item.id === task.submittedToOrganizationId);
            return {
                ...task,
                activity,
                submitter,
                submittedToOrganizationName: targetOrg?.name ?? ""
            };
        });
    }

    approve(taskId: string, reviewerId: string, remark?: string) {
        this.requireReviewer(reviewerId);
        return this.update(taskId, reviewerId, "approved", remark);
    }

    reject(taskId: string, reviewerId: string, reason?: string) {
        this.requireReviewer(reviewerId);
        return this.update(taskId, reviewerId, "rejected", reason);
    }

    dashboard(reviewerId: string) {
        this.requireReviewer(reviewerId);
        const state = this.storeService.getState();

        const pendingTasks = state.reviewTasks.filter((item) => item.status === "pending").map((task) => {
            const activity = state.activities.find((item) => item.id === task.activityId);
            const submitter = state.users.find((item) => item.id === task.submitterId);
            const targetOrg = state.organizations.find((item) => item.id === task.submittedToOrganizationId);
            return {
                ...task,
                activity,
                submitter,
                submittedToOrganizationName: targetOrg?.name ?? ""
            };
        });

        const latestActivities = [...state.activities]
            .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
            .slice(0, 8);

        return {
            metrics: {
                totalActivities: state.activities.length,
                pendingAudit: pendingTasks.length,
                unreadMessages: state.messages.filter((item) => !item.read).length,
                approvedCount: state.publishes.filter((item) => item.status === "approved").length,
                rejectedCount: state.publishes.filter((item) => item.status === "rejected").length,
                draftCount: state.publishes.filter((item) => item.status === "draft").length
            },
            publishes: state.publishes,
            activities: latestActivities,
            pendingTasks
        };
    }

    private requireReviewer(userId: string) {
        const state = this.storeService.getState();
        const user = state.users.find((item) => item.id === userId);
        if (!user) {
            throw new UnauthorizedException("User not found");
        }
        if (!["super_admin", "reviewer"].includes(user.role)) {
            throw new ForbiddenException("无权执行审核操作");
        }
        return user;
    }

    private update(taskId: string, reviewerId: string, nextStatus: "approved" | "rejected", remark?: string) {
        const now = new Date().toISOString();
        let found = false;

        this.storeService.mutate((draft) => {
            const task = draft.reviewTasks.find((item) => item.id === taskId);
            if (!task) {
                return;
            }
            found = true;
            task.status = nextStatus;
            task.remark = remark;
            task.updatedAt = now;

            const publish = draft.publishes.find((item) => item.id === task.publishId);
            if (publish) {
                publish.status = nextStatus;
                publish.feedback = remark;
            }

            const activity = draft.activities.find((item) => item.id === task.activityId);
            if (activity) {
                activity.status = nextStatus === "approved" ? "published" : "rejected";
            }

            draft.messages.push({
                id: `msg-${Date.now()}`,
                userId: task.submitterId,
                type: "review",
                title: nextStatus === "approved" ? "活动审核通过" : "活动审核驳回",
                content: nextStatus === "approved"
                    ? `你的活动已通过审核。${remark ? `备注：${remark}` : ""}`
                    : `你的活动未通过审核。${remark ? `原因：${remark}` : ""}`,
                time: now,
                read: false,
                activityId: task.activityId
            });
        });

        if (!found) {
            throw new NotFoundException("Review task not found");
        }

        return { taskId, reviewerId, status: nextStatus, remark };
    }
}
