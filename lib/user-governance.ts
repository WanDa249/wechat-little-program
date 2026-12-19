import type { Message } from "@/lib/domain-types"

export type UserRole = "user" | "official"

export interface DemoUser {
    id: string
    account: string
    password: string
    name: string
    avatar: string
    role: UserRole
    points: number
    level: number
    followers: number
    following: number
    followingOrganizations: string[]
    bio: string
    tagline: string
}

export interface ProfileChangeRequest {
    id: string
    userId: string
    userName: string
    role: UserRole
    oldName: string
    newName: string
    oldAvatar: string
    newAvatar: string
    oldBio: string
    newBio: string
    oldTagline: string
    newTagline: string
    status: "pending" | "approved" | "rejected"
    reason?: string
    createdAt: string
    reviewedAt?: string
}

export interface AdminActionLog {
    id: string
    userId: string
    userName: string
    action: string
    fromValue: string
    toValue: string
    createdAt: string
}

export interface RuntimeMessage extends Message {
    userId: string
    createdAt: string
}

export interface ActivitySubmissionRecord {
    activityId: string
    title: string
    submitterUserId: string
    submitterName: string
    status: "pending" | "approved" | "rejected"
    reviewerName?: string
    createdAt: string
    reviewedAt?: string
    reason?: string
}

const USERS_STORAGE_KEY = "wechat-demo-users"
const PROFILE_CHANGE_REQUESTS_KEY = "wechat-demo-profile-change-requests"
const ADMIN_ACTION_LOGS_KEY = "wechat-demo-admin-action-logs"
const RUNTIME_MESSAGES_KEY = "wechat-demo-runtime-messages"
const ACTIVITY_SUBMISSIONS_KEY = "wechat-demo-activity-submissions"

const OFFICIAL_ACCOUNT = {
    id: "official-1",
    account: "official_hust",
    password: "123456",
    name: "管理学院新闻宣传中心",
    avatar: "/pic/extracted/posters/A001.png",
    role: "official" as const,
    points: 4860,
    level: 8,
    followers: 156,
    following: 89,
    followingOrganizations: ["org-A001", "org-A002", "org-A006", "org-B101", "org-B103"],
    bio: "热爱校园活动，喜欢记录每一次相遇。",
    tagline: "户外｜摄影｜社交",
}

function isClient() {
    return typeof window !== "undefined"
}

function safeParseArray<T>(raw: string | null): T[] {
    if (!raw) return []
    try {
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? (parsed as T[]) : []
    } catch {
        return []
    }
}

function nowIso() {
    return new Date().toISOString()
}

function getApiBase() {
    return process.env.NEXT_PUBLIC_API_BASE || "/api"
}

function getAccessToken() {
    if (!isClient()) return ""
    try {
        const raw = window.localStorage.getItem("wechat-demo-auth-session")
        if (raw) {
            const parsed = JSON.parse(raw) as { accessToken?: string }
            if (parsed.accessToken) {
                return parsed.accessToken
            }
        }

        const adminRaw = window.localStorage.getItem("admin-auth-session")
        if (adminRaw) {
            const adminParsed = JSON.parse(adminRaw) as { accessToken?: string }
            if (adminParsed.accessToken) {
                return adminParsed.accessToken
            }
        }

        return ""
    } catch {
        return ""
    }
}

async function authedFetch(path: string, init?: RequestInit) {
    const accessToken = getAccessToken()
    if (!accessToken) {
        throw new Error("未登录")
    }

    const response = await fetch(`${getApiBase()}${path}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
            ...(init?.headers || {}),
        },
    })

    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
        throw new Error((body as { message?: string }).message || "请求失败")
    }

    if (body && typeof body === "object" && "data" in body) {
        return (body as { data: unknown }).data
    }
    return body
}

export function levelFromPoints(points: number) {
    if (points < 300) return 1
    if (points < 900) return 2
    if (points < 2000) return 3
    if (points < 3600) return 4
    if (points < 5600) return 5
    return 6 + Math.floor((points - 5600) / 2500)
}

export function canBeFollowed(target: { role?: string; level?: number }) {
    return target.role === "official" || (target.level ?? 1) >= 3
}

export function getGrowthRules() {
    return [
        { action: "每日登录", points: "+5", note: "每日上限 1 次" },
        { action: "报名并签到活动", points: "+20", note: "每场活动计 1 次" },
        { action: "提交活动评价（有效）", points: "+10", note: "每场活动计 1 次" },
        { action: "发布活动并通过审核", points: "+50", note: "官方号自动通过同样计分" },
        { action: "活动获得高质量反馈", points: "+30", note: "每场活动最多 2 次" },
        { action: "违规被驳回", points: "-40", note: "若严重违规可叠加处罚" },
    ]
}

export function ensureDemoUsers() {
    if (!isClient()) return [OFFICIAL_ACCOUNT]

    const existing = safeParseArray<DemoUser>(window.localStorage.getItem(USERS_STORAGE_KEY))
    if (existing.length === 0) {
        const seedUsers: DemoUser[] = [
            OFFICIAL_ACCOUNT,
            {
                id: "user-seed-1",
                account: "student001",
                password: "123456",
                name: "轻快的小海豚",
                avatar: "",
                role: "user",
                points: 680,
                level: 2,
                followers: 8,
                following: 12,
                followingOrganizations: ["org-A001"],
                bio: "热爱校园活动，喜欢结识同好。",
                tagline: "跑步｜音乐｜志愿",
            },
        ]
        window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(seedUsers))
        return seedUsers
    }

    const hasOfficial = existing.some((item) => item.account === OFFICIAL_ACCOUNT.account)
    if (!hasOfficial) {
        const next = [OFFICIAL_ACCOUNT, ...existing]
        window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(next))
        return next
    }

    return existing
}

export function getDemoUsers() {
    if (!isClient()) return [OFFICIAL_ACCOUNT]
    return ensureDemoUsers()
}

export function saveDemoUsers(users: DemoUser[]) {
    if (!isClient()) return
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
}

export function getUserById(userId: string) {
    return getDemoUsers().find((item) => item.id === userId) || null
}

export function getUserByAccount(account: string) {
    const normalized = account.trim().toLowerCase()
    return getDemoUsers().find((item) => item.account.toLowerCase() === normalized) || null
}

export function registerAccount(options: { account: string; password: string; name: string }) {
    const account = options.account.trim()
    const password = options.password.trim()
    const name = options.name.trim()

    if (!account) {
        return { ok: false as const, error: "账号不能为空" }
    }

    if (!name) {
        return { ok: false as const, error: "昵称不能为空" }
    }

    if (password.length < 6) {
        return { ok: false as const, error: "密码至少 6 位" }
    }

    const users = getDemoUsers()
    const existed = users.some((item) => item.account.toLowerCase() === account.toLowerCase())
    if (existed) {
        return { ok: false as const, error: "账号已存在" }
    }

    const nextUser: DemoUser = {
        id: `user-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
        account,
        password,
        name,
        avatar: "",
        role: "user",
        points: 80,
        level: levelFromPoints(80),
        followers: 0,
        following: 0,
        followingOrganizations: [],
        bio: "",
        tagline: "",
    }

    saveDemoUsers([nextUser, ...users])
    return { ok: true as const, user: nextUser }
}

export function loginWithAccount(options: { account: string; password: string }) {
    const account = options.account.trim()
    const password = options.password.trim()
    const user = getUserByAccount(account)

    if (!user || user.password !== password) {
        return { ok: false as const, error: "账号或密码错误" }
    }

    return { ok: true as const, user }
}

export function updateUserProfile(userId: string, changes: Partial<Pick<DemoUser, "name" | "avatar" | "bio" | "tagline" | "points" | "followingOrganizations" | "followers" | "following">>) {
    const users = getDemoUsers()
    const idx = users.findIndex((item) => item.id === userId)
    if (idx < 0) return null

    const next = { ...users[idx], ...changes }
    if (typeof changes.points === "number") {
        next.level = levelFromPoints(changes.points)
    }

    const result = [...users]
    result[idx] = next
    saveDemoUsers(result)
    return next
}

export function appendAdminActionLog(log: Omit<AdminActionLog, "id" | "createdAt">) {
    if (!isClient()) return
    const current = safeParseArray<AdminActionLog>(window.localStorage.getItem(ADMIN_ACTION_LOGS_KEY))
    const next: AdminActionLog = {
        ...log,
        id: `admin-log-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
        createdAt: nowIso(),
    }
    window.localStorage.setItem(ADMIN_ACTION_LOGS_KEY, JSON.stringify([next, ...current]))
}

export function getAdminActionLogs() {
    if (!isClient()) return [] as AdminActionLog[]
    return safeParseArray<AdminActionLog>(window.localStorage.getItem(ADMIN_ACTION_LOGS_KEY))
}

export function submitProfileChangeRequest(options: {
    userId: string
    role: UserRole
    oldName: string
    newName: string
    oldAvatar: string
    newAvatar: string
    oldBio: string
    newBio: string
    oldTagline: string
    newTagline: string
}) {
    const user = getUserById(options.userId)
    if (!user) {
        return { ok: false as const, error: "用户不存在" }
    }

    if (options.role === "official") {
        const current = safeParseArray<ProfileChangeRequest>(window.localStorage.getItem(PROFILE_CHANGE_REQUESTS_KEY))
        const pending: ProfileChangeRequest = {
            id: `profile-change-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
            userId: user.id,
            userName: user.name,
            role: "official",
            oldName: options.oldName,
            newName: options.newName,
            oldAvatar: options.oldAvatar,
            newAvatar: options.newAvatar,
            oldBio: options.oldBio,
            newBio: options.newBio,
            oldTagline: options.oldTagline,
            newTagline: options.newTagline,
            status: "pending",
            createdAt: nowIso(),
        }
        window.localStorage.setItem(PROFILE_CHANGE_REQUESTS_KEY, JSON.stringify([pending, ...current]))

        appendAdminActionLog({
            userId: user.id,
            userName: user.name,
            action: "官方账号提交资料修改申请",
            fromValue: `${options.oldName} / ${options.oldTagline || "无"}`,
            toValue: `${options.newName} / ${options.newTagline || "无"}`,
        })

        return { ok: true as const, mode: "pending" as const }
    }

    const updated = updateUserProfile(user.id, {
        name: options.newName,
        avatar: options.newAvatar,
        bio: options.newBio,
        tagline: options.newTagline,
    })

    appendAdminActionLog({
        userId: user.id,
        userName: user.name,
        action: "个人账号资料已变更（免审，仅提示）",
        fromValue: `${options.oldName} / ${options.oldTagline || "无"}`,
        toValue: `${options.newName} / ${options.newTagline || "无"}`,
    })

    return { ok: true as const, mode: "applied" as const, user: updated }
}

export function getProfileChangeRequests() {
    if (!isClient()) return [] as ProfileChangeRequest[]
    return safeParseArray<ProfileChangeRequest>(window.localStorage.getItem(PROFILE_CHANGE_REQUESTS_KEY))
}

export async function getProfileChangeRequestsRemote() {
    const data = await authedFetch("/auth/admin/profile-change-requests")
    return Array.isArray(data) ? (data as ProfileChangeRequest[]) : []
}

export async function submitProfileChangeRequestRemote(options: {
    newName: string
    newAvatar: string
    newBio: string
    newTagline: string
}) {
    return authedFetch("/auth/me/profile", {
        method: "PATCH",
        body: JSON.stringify({
            name: options.newName,
            avatar: options.newAvatar,
            bio: options.newBio,
            tagline: options.newTagline,
        }),
    })
}

export async function reviewProfileChangeRequestRemote(options: { requestId: string; approved: boolean; reason?: string }) {
    return authedFetch(`/auth/admin/profile-change-requests/${options.requestId}/review`, {
        method: "POST",
        body: JSON.stringify({ approved: options.approved, reason: options.reason }),
    })
}

export async function followOrganizationRemote(organizationId: string, follow: boolean) {
    return authedFetch(`/auth/me/follow-organizations/${organizationId}`, {
        method: follow ? "POST" : "DELETE",
    })
}

export function appendRuntimeMessage(message: Omit<RuntimeMessage, "id" | "createdAt" | "read" | "time"> & { time?: string }) {
    if (!isClient()) return
    const list = safeParseArray<RuntimeMessage>(window.localStorage.getItem(RUNTIME_MESSAGES_KEY))
    const next: RuntimeMessage = {
        ...message,
        id: `runtime-msg-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
        createdAt: nowIso(),
        read: false,
        time: message.time || "刚刚",
    }
    window.localStorage.setItem(RUNTIME_MESSAGES_KEY, JSON.stringify([next, ...list]))
}

export function getRuntimeMessagesByUser(userId?: string | null) {
    if (!isClient() || !userId) return [] as RuntimeMessage[]
    const list = safeParseArray<RuntimeMessage>(window.localStorage.getItem(RUNTIME_MESSAGES_KEY))
    return list.filter((item) => item.userId === userId)
}

export function reviewProfileChangeRequest(options: { requestId: string; approved: boolean; reason?: string }) {
    if (!isClient()) {
        return { ok: false as const, error: "当前环境不支持" }
    }

    const list = getProfileChangeRequests()
    const idx = list.findIndex((item) => item.id === options.requestId)
    if (idx < 0) {
        return { ok: false as const, error: "申请不存在" }
    }

    const target = list[idx]
    if (target.status !== "pending") {
        return { ok: false as const, error: "该申请已处理" }
    }

    const reviewed: ProfileChangeRequest = {
        ...target,
        status: options.approved ? "approved" : "rejected",
        reason: options.reason?.trim() || undefined,
        reviewedAt: nowIso(),
    }

    const nextList = [...list]
    nextList[idx] = reviewed
    window.localStorage.setItem(PROFILE_CHANGE_REQUESTS_KEY, JSON.stringify(nextList))

    if (options.approved) {
        updateUserProfile(target.userId, {
            name: target.newName,
            avatar: target.newAvatar,
            bio: target.newBio,
            tagline: target.newTagline,
        })
    }

    appendRuntimeMessage({
        userId: target.userId,
        type: "system",
        title: options.approved ? "官方资料修改已通过" : "官方资料修改被驳回",
        content: options.approved
            ? `你提交的资料修改申请已通过，当前昵称已更新为“${target.newName}”。`
            : `你提交的资料修改申请未通过。${reviewed.reason ? `原因：${reviewed.reason}` : "请根据平台规范调整后重提。"}`,
    })

    appendAdminActionLog({
        userId: target.userId,
        userName: target.userName,
        action: options.approved ? "审核通过官方资料修改" : "驳回官方资料修改",
        fromValue: `${target.oldName} / ${target.oldTagline || "无"}`,
        toValue: `${target.newName} / ${target.newTagline || "无"}`,
    })

    return { ok: true as const }
}

export function getActivitySubmissions() {
    if (!isClient()) return [] as ActivitySubmissionRecord[]
    return safeParseArray<ActivitySubmissionRecord>(window.localStorage.getItem(ACTIVITY_SUBMISSIONS_KEY))
}

export function upsertActivitySubmission(record: Omit<ActivitySubmissionRecord, "createdAt">) {
    if (!isClient()) return
    const list = getActivitySubmissions()
    const idx = list.findIndex((item) => item.activityId === record.activityId)
    const nextRecord: ActivitySubmissionRecord = {
        ...record,
        createdAt: idx >= 0 ? list[idx].createdAt : nowIso(),
    }

    const next = [...list]
    if (idx >= 0) {
        next[idx] = nextRecord
    } else {
        next.unshift(nextRecord)
    }

    window.localStorage.setItem(ACTIVITY_SUBMISSIONS_KEY, JSON.stringify(next))
}

export function reviewActivitySubmission(options: { activityId: string; approved: boolean; reviewerName: string; reason?: string }) {
    if (!isClient()) return
    const list = getActivitySubmissions()
    const idx = list.findIndex((item) => item.activityId === options.activityId)
    if (idx < 0) {
        const rawSession = window.localStorage.getItem("wechat-demo-auth-session")
        const parsedSession = rawSession ? JSON.parse(rawSession) : null
        const userId = parsedSession?.profile?.id
        if (typeof userId === "string") {
            appendRuntimeMessage({
                userId,
                type: "review",
                title: options.approved ? "活动审核通过" : "活动审核驳回",
                content: options.approved
                    ? "你提交的活动已通过审核并上线。"
                    : `你提交的活动被驳回。${options.reason ? `原因：${options.reason}` : "请根据规范修改后重提。"}`,
                activityId: options.activityId,
            })
        }
        return
    }

    const target = list[idx]
    const reviewed: ActivitySubmissionRecord = {
        ...target,
        status: options.approved ? "approved" : "rejected",
        reviewerName: options.reviewerName,
        reviewedAt: nowIso(),
        reason: options.reason?.trim() || undefined,
    }

    const next = [...list]
    next[idx] = reviewed
    window.localStorage.setItem(ACTIVITY_SUBMISSIONS_KEY, JSON.stringify(next))

    appendRuntimeMessage({
        userId: target.submitterUserId,
        type: "review",
        title: options.approved ? "活动审核通过" : "活动审核驳回",
        content: options.approved
            ? `你发布的活动“${target.title}”已通过审核并上线。`
            : `你发布的活动“${target.title}”被驳回。${options.reason ? `原因：${options.reason}` : "请根据规范修改后重提。"}`,
        activityId: options.activityId,
    })
}
