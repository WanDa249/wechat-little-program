import { loadAuthSession, saveAuthSession, type AuthSession } from "@/lib/auth-client"
import type { Activity, Message, Organization, PublishHistoryRecord, RegistrationRecord, ReviewTask } from "@/lib/domain-types"

export class ApiRequestError extends Error {
    status: number

    constructor(status: number, message: string) {
        super(message)
        this.status = status
        this.name = "ApiRequestError"
    }
}

function getApiBase() {
    return process.env.NEXT_PUBLIC_API_BASE || "/api"
}

function unwrap<T>(payload: unknown): T {
    if (payload && typeof payload === "object" && "data" in payload) {
        return (payload as { data: T }).data
    }
    return payload as T
}

let inflightRefresh: Promise<string> | null = null

async function refreshAccessToken() {
    if (typeof window === "undefined") return ""
    if (inflightRefresh) return inflightRefresh

    const session = loadAuthSession()
    if (!session?.refreshToken) return ""

    inflightRefresh = (async () => {
        try {
            const response = await fetch(`${getApiBase()}/auth/refresh`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ refreshToken: session.refreshToken }),
            })

            if (!response.ok) return ""

            const payload = unwrap<AuthSession>(await response.json().catch(() => ({})))
            if (!payload?.accessToken) return ""

            saveAuthSession(payload)
            return payload.accessToken
        } catch {
            return ""
        } finally {
            inflightRefresh = null
        }
    })()

    return inflightRefresh
}

async function uploadMultipart<T>(path: string, file: File): Promise<T> {
    const run = async (tokenOverride?: string) => {
        const headers = new Headers()
        const token = tokenOverride || getToken()
        if (token) {
            headers.set("Authorization", `Bearer ${token}`)
        }

        const formData = new FormData()
        formData.append("file", file, file.name)

        const response = await fetch(`${getApiBase()}${path}`, {
            method: "POST",
            headers,
            body: formData,
        })

        const payload = await response.json().catch(() => ({}))
        if (!response.ok) {
            const message = (payload && typeof payload === "object" && "message" in payload)
                ? String((payload as { message: string }).message)
                : `HTTP ${response.status}`
            throw new ApiRequestError(response.status, message)
        }
        return unwrap<T>(payload)
    }

    try {
        return await run()
    } catch (error) {
        if (error instanceof ApiRequestError && error.status === 401) {
            const refreshedToken = await refreshAccessToken()
            if (refreshedToken) {
                return run(refreshedToken)
            }
        }
        throw error
    }
}

function getToken() {
    if (typeof window === "undefined") return ""
    const isAdminRoute = window.location.pathname.startsWith("/admin")

    const getAdminToken = () => {
        try {
            const adminRaw = window.localStorage.getItem("admin-auth-session")
            if (!adminRaw) return ""
            const parsed = JSON.parse(adminRaw) as { accessToken?: string }
            return parsed.accessToken || ""
        } catch {
            return ""
        }
    }

    const adminToken = getAdminToken()
    const userToken = loadAuthSession()?.accessToken || ""

    if (isAdminRoute) {
        return adminToken || userToken
    }
    return userToken || adminToken
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const run = async (tokenOverride?: string) => {
        const token = tokenOverride || getToken()
        const headers = new Headers(init?.headers || {})
        if (!headers.has("Content-Type") && init?.body) {
            headers.set("Content-Type", "application/json")
        }
        if (token) {
            headers.set("Authorization", `Bearer ${token}`)
        }

        const response = await fetch(`${getApiBase()}${path}`, { ...init, headers })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) {
            const message = (payload && typeof payload === "object" && "message" in payload)
                ? String((payload as { message: string }).message)
                : `HTTP ${response.status}`
            throw new ApiRequestError(response.status, message)
        }
        return unwrap<T>(payload)
    }

    try {
        return await run()
    } catch (error) {
        if (error instanceof ApiRequestError && error.status === 401) {
            const refreshedToken = await refreshAccessToken()
            if (refreshedToken) {
                return run(refreshedToken)
            }
        }
        throw error
    }
}

export const apiClient = {
    getActivities: (
        keywordOrOptions?:
            | string
            | { keyword?: string; category?: string; page?: number; pageSize?: number; sortBy?: "distance" | "time" }
    ) => {
        const options = typeof keywordOrOptions === "string" ? { keyword: keywordOrOptions } : (keywordOrOptions || {})
        const params = new URLSearchParams()
        if (options.keyword) params.set("keyword", options.keyword)
        if (options.category) params.set("category", options.category)
        if (options.sortBy) params.set("sortBy", options.sortBy)
        if (options.page) params.set("page", String(options.page))
        params.set("pageSize", String(options.pageSize ?? 50))
        return request<{ list: Activity[]; page?: number; pageSize?: number; total?: number }>(
            `/activities?${params.toString()}`
        )
    },
    logout: (refreshToken?: string) => request<{ success: boolean }>("/auth/logout", {
        method: "POST",
        body: JSON.stringify(refreshToken ? { refreshToken } : {})
    }),
    getFeaturedActivities: () => request<Activity[]>("/activities/featured"),
    getActivity: (id: string) => request<Activity>(`/activities/${id}`),
    getActivityFavoriteStatus: (id: string) => request<{ activityId: string; isFavorite: boolean }>(`/activities/${id}/favorite-status`),
    favoriteActivity: (id: string) => request<{ activityId: string; isFavorite: boolean }>(`/activities/${id}/favorite`, { method: "POST" }),
    unfavoriteActivity: (id: string) => request<{ activityId: string; isFavorite: boolean }>(`/activities/${id}/favorite`, { method: "DELETE" }),
    getActivityRegistrationStatus: (id: string) => request<{ activityId: string; status: string }>(`/activities/${id}/registration-status`),
    registerActivity: (id: string) => request<{ activityId: string; status: string }>(`/activities/${id}/registrations`, { method: "POST" }),
    getActivityReviewStatus: (id: string) => request<{ activityId: string; reviewed: boolean }>(`/activities/${id}/review-status`),
    createActivityReview: (id: string, payload: { rating: number; content: string }) => request<{
        activityId: string
        review: { id: string; rating: number; content: string; createdAt: string }
        duplicated: boolean
    }>(`/activities/${id}/reviews`, { method: "POST", body: JSON.stringify(payload) }),
    getMessages: (type?: string) => request<Message[]>(`/messages${type ? `?type=${encodeURIComponent(type)}` : ""}`),
    getMessage: (id: string) => request<Message>(`/messages/${id}`),
    readMessage: (id: string) => request<{ id: string; read: boolean }>(`/messages/${id}/read`, { method: "PUT" }),
    readAllMessages: () => request<{ success: boolean }>("/messages/read-all", { method: "PUT" }),
    getPublishHistory: () => request<PublishHistoryRecord[]>("/publish/history"),
    getPublishDrafts: (kind?: "activity" | "post") => request<Array<{
        id: string
        userId: string
        kind: "activity" | "post"
        title: string
        payloadJson: string
        submitTime: string
        updatedAt: string
    }>>(`/publish/drafts${kind ? `?kind=${encodeURIComponent(kind)}` : ""}`),
    saveActivityDraft: (payload: Record<string, unknown>) => request<{ id: string; kind: "activity"; title: string; updatedAt: string }>("/publish/drafts/activity", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    savePostDraft: (payload: Record<string, unknown>) => request<{ id: string; kind: "post"; title: string; updatedAt: string }>("/publish/drafts/post", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    deletePublishDraft: (id: string) => request<{ success: boolean; draftId: string }>(`/publish/drafts/${id}`, { method: "DELETE" }),
    createActivityPublish: (payload: {
        title: string
        category: string
        cover?: string
        proposalFile?: string
        location: string
        date: string
        time: string
        description: string
        tags?: string[]
        timeline?: Array<{ time: string; content: string }>
        rules?: string[]
        estimatedDuration?: string
    }) => request<{ publishId: string; activityId: string; reviewTaskId: string; status: string }>("/publish/activities", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    createPostPublish: (payload: { title: string; content: string; images?: string[]; topics?: string[] }) => request<{
        id: string
        userId: string
        title: string
        content: string
        images?: string[]
        topics?: string[]
        status: string
        submitTime: string
    }>("/publish/posts", {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    getMyFavorites: () => request<Activity[]>("/activities/me/favorites"),
    getMyRegistrations: () => request<RegistrationRecord[]>("/activities/me/registrations"),
    getOrganizations: () => request<Organization[]>("/activities/organizations"),
    followOrganization: (organizationId: string) => request<{ organizationId: string; followed: boolean }>(`/auth/me/follow-organizations/${organizationId}`, { method: "POST" }),
    unfollowOrganization: (organizationId: string) => request<{ organizationId: string; followed: boolean }>(`/auth/me/follow-organizations/${organizationId}`, { method: "DELETE" }),
    redeemReward: (payload: { rewardId: string; rewardName: string; cost: number }) => request<{
        rewardId: string
        rewardName: string
        cost: number
        success: boolean
        profile: {
            id: string
            name: string
            points: number
            level: number
            followers: number
            following: number
            followingOrganizations: string[]
        }
    }>("/auth/me/redeem-reward", { method: "POST", body: JSON.stringify(payload) }),
    createSupportTicket: (payload: { category: "chat" | "bug" | "suggestion" | "account" | "report"; content?: string }) => request<{
        ticketId: string
        category: string
        status: string
    }>("/auth/me/support-tickets", { method: "POST", body: JSON.stringify(payload) }),
    getReviewTasks: () => request<ReviewTask[]>("/review/tasks"),
    approveReviewTask: (taskId: string, remark?: string) => request(`/review/${taskId}/approve`, { method: "POST", body: JSON.stringify({ remark }) }),
    rejectReviewTask: (taskId: string, reason?: string) => request(`/review/${taskId}/reject`, { method: "POST", body: JSON.stringify({ reason }) }),
    getReviewDashboard: () => request<{
        metrics: {
            totalActivities: number
            pendingAudit: number
            unreadMessages: number
            approvedCount: number
            rejectedCount: number
            draftCount: number
        }
        publishes: PublishHistoryRecord[]
        activities: Activity[]
        pendingTasks: ReviewTask[]
    }>("/review/dashboard"),
    getAdminSnapshot: () => request<{
        operator: { id: string; name: string; role: string }
        metrics: {
            users: number
            organizations: number
            activities: number
            messages: number
            publishes: number
            reviewTasks: number
            registrations: number
            favorites: number
            reviews: number
            profileChangeRequests: number
        }
        users: Array<{
            id: string
            account?: string
            openId?: string
            name: string
            avatar: string
            role: string
            points: number
            level: number
            followers: number
            following: number
            followingOrganizations: string[]
            bio?: string
            tagline?: string
            hasPassword: boolean
        }>
        organizations: Organization[]
        activities: Array<Activity & { organizerName?: string; organizationName?: string }>
        messages: Array<Message & { userName?: string }>
        publishes: Array<PublishHistoryRecord & { userName?: string; activityTitle?: string; userId: string }>
        reviewTasks: ReviewTask[]
        registrations: Array<RegistrationRecord & { userName?: string; activityTitle?: string }>
        favorites: Array<{ id: string; userId: string; activityId: string; createdAt: string; userName?: string; activityTitle?: string }>
        reviews: Array<{ id: string; userId: string; activityId: string; rating: number; content: string; createdAt: string; userName?: string; activityTitle?: string }>
        profileChangeRequests: Array<{
            id: string
            userId: string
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
            reviewerId?: string
        }>
    }>("/auth/admin/snapshot"),
    adminUpdateUser: (id: string, payload: Record<string, unknown>) => request(`/auth/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
    }),
    adminDeleteUser: (id: string) => request(`/auth/admin/users/${id}`, { method: "DELETE" }),
    adminResetUserPassword: (id: string, password?: string) => request(`/auth/admin/users/${id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ password })
    }),
    adminUpdateActivity: (id: string, payload: Record<string, unknown>) => request(`/auth/admin/activities/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
    }),
    adminDeleteActivity: (id: string) => request(`/auth/admin/activities/${id}`, { method: "DELETE" }),
    adminDeleteMessage: (id: string) => request(`/auth/admin/messages/${id}`, { method: "DELETE" }),
    adminBroadcastMessage: (payload: Record<string, unknown>) => request(`/auth/admin/messages/broadcast`, {
        method: "POST",
        body: JSON.stringify(payload)
    }),
    uploadImage: (file: File) => uploadMultipart<{ url: string; fileName: string; mimeType: string; size: number }>("/uploads/images", file),
    uploadDocument: (file: File) => uploadMultipart<{ url: string; fileName: string; mimeType: string; size: number }>("/uploads/documents", file),
}
