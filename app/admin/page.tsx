"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
    Activity,
    ArrowRight,
    BadgeCheck,
    BarChart3,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Database,
    KeyRound,
    LogOut,
    MessageCircle,
    RefreshCw,
    Send,
    Shield,
    ShieldAlert,
    Trash2,
    Users,
    XCircle,
} from "lucide-react"
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts"
import { ApiRequestError, apiClient } from "@/lib/api-client"
import type { Activity as ActivityEntity, PublishHistoryRecord, ReviewTask } from "@/lib/domain-types"
import {
    getAdminActionLogs,
    getProfileChangeRequests,
    getProfileChangeRequestsRemote,
    reviewProfileChangeRequest,
    reviewProfileChangeRequestRemote,
    type AdminActionLog,
    type ProfileChangeRequest,
} from "@/lib/user-governance"

const ADMIN_USERNAME = "Ecan"
const ADMIN_SESSION_KEY = "admin-standalone-session"
const ADMIN_AUTH_SESSION_KEY = "admin-auth-session"

function getApiBase() {
    return process.env.NEXT_PUBLIC_API_BASE || "/api"
}

function getStatusData() {
    return [
        { name: "待审核", value: 0, color: "#0A84FF" },
        { name: "已通过", value: 0, color: "#34C759" },
        { name: "已驳回", value: 0, color: "#FF3B30" },
        { name: "草稿", value: 0, color: "#8E8E93" },
    ]
}

function getStatusDataFromPublishes(records: PublishHistoryRecord[]) {
    const base = {
        pending: 0,
        approved: 0,
        rejected: 0,
        draft: 0,
    }

    for (const item of records) {
        if (item.status in base) {
            base[item.status as keyof typeof base] += 1
        }
    }

    return [
        { name: "待审核", value: base.pending, color: "#0A84FF" },
        { name: "已通过", value: base.approved, color: "#34C759" },
        { name: "已驳回", value: base.rejected, color: "#FF3B30" },
        { name: "草稿", value: base.draft, color: "#8E8E93" },
    ]
}

function getCategoryData(activities: ActivityEntity[]) {
    const map = new Map<string, number>()
    for (const activity of activities) {
        map.set(activity.category, (map.get(activity.category) || 0) + 1)
    }

    return Array.from(map.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
}

function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [errorMessage, setErrorMessage] = useState("")

    const [isSubmitting, setIsSubmitting] = useState(false)

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        try {
            setIsSubmitting(true)
            const response = await fetch(`${getApiBase()}/auth/login/account`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    account: username,
                    password,
                }),
            })

            const payload = await response.json().catch(() => ({})) as { data?: { accessToken?: string; refreshToken?: string } }

            if (response.ok && payload.data?.accessToken) {
                window.localStorage.setItem(ADMIN_SESSION_KEY, "ok")
                window.localStorage.setItem(ADMIN_AUTH_SESSION_KEY, JSON.stringify(payload.data))
                setErrorMessage("")
                onSuccess()
                return
            }

            setErrorMessage("账号或密码错误，仅管理员可登录")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] px-6 py-8 text-foreground">
            <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[480px] items-center justify-center">
                <div className="ios-glass w-full rounded-[2rem] bg-white/78 p-6 ring-1 ring-black/[0.05] shadow-[0_24px_50px_-34px_rgba(15,23,42,0.25)]">
                    <div className="mb-6">
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#0A84FF]/10 px-3 py-1 text-[12px] font-semibold text-[#0A84FF]">
                            <Shield className="h-3.5 w-3.5" />
                            管理员验证
                        </div>
                        <h1 className="text-[30px] font-bold tracking-tight text-foreground">后台管理登录</h1>
                        <p className="mt-2 text-[14px] text-muted-foreground">仅支持管理员账号密码登录，不提供普通用户入口。</p>
                    </div>

                    <form className="space-y-4" onSubmit={onSubmit}>
                        <div>
                            <label className="mb-1.5 block text-[13px] font-medium text-muted-foreground">账号</label>
                            <input
                                value={username}
                                onChange={(event) => setUsername(event.target.value)}
                                className="h-12 w-full rounded-[1rem] border border-black/[0.08] bg-white/85 px-3 text-[15px] outline-none transition-shadow focus:shadow-[0_0_0_3px_rgba(10,132,255,0.18)]"
                                placeholder="请输入管理员账号"
                                autoComplete="username"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-[13px] font-medium text-muted-foreground">密码</label>
                            <input
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                type="password"
                                className="h-12 w-full rounded-[1rem] border border-black/[0.08] bg-white/85 px-3 text-[15px] outline-none transition-shadow focus:shadow-[0_0_0_3px_rgba(10,132,255,0.18)]"
                                placeholder="请输入密码"
                                autoComplete="current-password"
                            />
                        </div>

                        {errorMessage && (
                            <div className="rounded-[0.95rem] bg-[#FF3B30]/10 px-3 py-2 text-[13px] text-[#C4251C]">{errorMessage}</div>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="ios-press flex h-12 w-full items-center justify-center rounded-[1rem] bg-[linear-gradient(135deg,#0A84FF_0%,#52A8FF_56%,#36D1DC_100%)] text-[15px] font-semibold text-white shadow-[0_16px_30px_-18px_rgba(10,132,255,0.85)] transition-all hover:brightness-105"
                        >
                            {isSubmitting ? "登录中..." : "登录管理后台"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
    const [dashboard, setDashboard] = useState<{
        metrics: {
            totalActivities: number
            pendingAudit: number
            unreadMessages: number
            approvedCount: number
            rejectedCount: number
            draftCount: number
        }
        publishes: PublishHistoryRecord[]
        activities: ActivityEntity[]
        pendingTasks: ReviewTask[]
    }>({
        metrics: {
            totalActivities: 0,
            pendingAudit: 0,
            unreadMessages: 0,
            approvedCount: 0,
            rejectedCount: 0,
            draftCount: 0,
        },
        publishes: [],
        activities: [],
        pendingTasks: [],
    })

    const dotColorClassMap: Record<string, string> = {
        "待审核": "bg-[#0A84FF]",
        "已通过": "bg-[#34C759]",
        "已驳回": "bg-[#FF3B30]",
        "草稿": "bg-[#8E8E93]",
    }

    const pendingTaskCards = dashboard.pendingTasks
        .map((task) => ({ taskId: task.id, activity: task.activity }))
        .filter((item): item is { taskId: string; activity: ActivityEntity } => Boolean(item.activity))
    const [profileRequests, setProfileRequests] = useState<ProfileChangeRequest[]>([])
    const [adminLogs, setAdminLogs] = useState<AdminActionLog[]>([])
    const [adminSnapshot, setAdminSnapshot] = useState<Awaited<ReturnType<typeof apiClient.getAdminSnapshot>> | null>(null)
    const [snapshotLoading, setSnapshotLoading] = useState(false)
    const [actionNotice, setActionNotice] = useState("")
    const [activeConsoleTab, setActiveConsoleTab] = useState<"users" | "activities" | "messages" | "records">("users")
    const [broadcastTitle, setBroadcastTitle] = useState("")
    const [broadcastContent, setBroadcastContent] = useState("")
    const [broadcastTargetUserId, setBroadcastTargetUserId] = useState("all")

    const focusConsoleTab = (tab: "users" | "activities" | "messages" | "records") => {
        setActiveConsoleTab(tab)
        const container = document.getElementById("admin-god-console")
        if (container) {
            container.scrollIntoView({ behavior: "smooth", block: "start" })
        }
    }

    const focusPendingSection = () => {
        const section = document.getElementById("admin-pending-review")
        if (section) {
            section.scrollIntoView({ behavior: "smooth", block: "start" })
        }
    }

    const displayedPublishes = useMemo(
        () => (dashboard.publishes.length > 0 ? dashboard.publishes : (adminSnapshot?.publishes ?? [])),
        [dashboard.publishes, adminSnapshot]
    )
    const displayedActivities = useMemo(
        () => (dashboard.activities.length > 0 ? dashboard.activities : (adminSnapshot?.activities ?? [])),
        [dashboard.activities, adminSnapshot]
    )
    const statusData = useMemo(() => getStatusDataFromPublishes(displayedPublishes), [displayedPublishes])
    const categoryData = useMemo(() => getCategoryData(displayedActivities), [displayedActivities])
    const latestActivities = displayedActivities.slice(0, 5)

    const isUnauthorizedError = (error: unknown) => {
        if (error instanceof ApiRequestError) {
            return error.status === 401
        }
        const message = error instanceof Error ? error.message : String(error)
        return message.includes("HTTP 401")
    }

    const logoutWithNotice = () => {
        setActionNotice("管理员登录态已失效，请重新登录。")
        onLogout()
    }

    const syncGovernance = async () => {
        setSnapshotLoading(true)
        let reviewDashboardFailed = false
        try {
            const result = await apiClient.getReviewDashboard()
            setDashboard(result)
        } catch (error) {
            if (isUnauthorizedError(error)) {
                logoutWithNotice()
                setSnapshotLoading(false)
                return
            }
            reviewDashboardFailed = true
        }

        try {
            const snapshot = await apiClient.getAdminSnapshot()
            setAdminSnapshot(snapshot)
            if (reviewDashboardFailed) {
                const publishes = snapshot.publishes
                const approvedCount = publishes.filter((item) => item.status === "approved").length
                const rejectedCount = publishes.filter((item) => item.status === "rejected").length
                const draftCount = publishes.filter((item) => item.status === "draft").length
                const pendingAudit = snapshot.reviewTasks.filter((item) => item.status === "pending").length
                const unreadMessages = snapshot.messages.filter((item) => !item.read).length

                setDashboard({
                    metrics: {
                        totalActivities: snapshot.activities.length,
                        pendingAudit,
                        unreadMessages,
                        approvedCount,
                        rejectedCount,
                        draftCount,
                    },
                    publishes,
                    activities: snapshot.activities,
                    pendingTasks: snapshot.reviewTasks,
                })
                setActionNotice("审核看板接口暂不可用，已自动切换为快照数据展示。")
            }
        } catch (error) {
            if (isUnauthorizedError(error)) {
                logoutWithNotice()
                setSnapshotLoading(false)
                return
            }
            setAdminSnapshot(null)
        }

        try {
            const remoteRequests = await getProfileChangeRequestsRemote()
            setProfileRequests((remoteRequests ?? []).filter(Boolean))
        } catch (error) {
            if (isUnauthorizedError(error)) {
                setProfileRequests((getProfileChangeRequests() ?? []).filter(Boolean))
            } else {
                setProfileRequests((getProfileChangeRequests() ?? []).filter(Boolean))
            }
        }
        setAdminLogs(getAdminActionLogs())
        setSnapshotLoading(false)
    }

    useEffect(() => {
        void syncGovernance()
    }, [])

    const hasDashboardData =
        dashboard.metrics.totalActivities > 0 ||
        dashboard.publishes.length > 0 ||
        dashboard.activities.length > 0 ||
        dashboard.pendingTasks.length > 0

    const totalActivities = hasDashboardData ? dashboard.metrics.totalActivities : (adminSnapshot?.metrics.activities ?? 0)
    const pendingAudit = hasDashboardData ? dashboard.metrics.pendingAudit : ((adminSnapshot?.reviewTasks ?? []).filter((item) => item.status === "pending").length)
    const unreadMessages = hasDashboardData ? dashboard.metrics.unreadMessages : ((adminSnapshot?.messages ?? []).filter((item) => !item.read).length)
    const approvedCount = hasDashboardData ? dashboard.metrics.approvedCount : ((adminSnapshot?.publishes ?? []).filter((item) => item.status === "approved").length)
    const rejectedCount = hasDashboardData ? dashboard.metrics.rejectedCount : ((adminSnapshot?.publishes ?? []).filter((item) => item.status === "rejected").length)
    const draftCount = hasDashboardData ? dashboard.metrics.draftCount : ((adminSnapshot?.publishes ?? []).filter((item) => item.status === "draft").length)

    const pendingProfileRequests = profileRequests.filter((item) => item.status === "pending")
    const allUsers = (adminSnapshot?.users ?? []).filter((item): item is NonNullable<typeof item> => Boolean(item))
    const allActivities = (adminSnapshot?.activities ?? []).filter((item): item is NonNullable<typeof item> => Boolean(item))
    const allMessages = (adminSnapshot?.messages ?? []).filter((item): item is NonNullable<typeof item> => Boolean(item))
    const allPublishes = (adminSnapshot?.publishes ?? []).filter((item): item is NonNullable<typeof item> => Boolean(item))
    const allRegistrations = (adminSnapshot?.registrations ?? []).filter((item): item is NonNullable<typeof item> => Boolean(item))
    const allFavorites = (adminSnapshot?.favorites ?? []).filter((item): item is NonNullable<typeof item> => Boolean(item))
    const allReviews = (adminSnapshot?.reviews ?? []).filter((item): item is NonNullable<typeof item> => Boolean(item))

    const runAdminAction = async (action: () => Promise<unknown>, successText: string) => {
        try {
            await action()
            setActionNotice(successText)
            await syncGovernance()
        } catch (error) {
            const message = error instanceof Error ? error.message : "操作失败"
            if (isUnauthorizedError(error)) {
                logoutWithNotice()
                return
            }
            setActionNotice(`操作失败：${message}`)
        }
    }

    const editUserGovernance = (userId: string, userName: string, current: { points: number; level: number; followers: number; following: number }) => {
        const input = window.prompt(
            "请输入权益参数（积分,等级,粉丝,关注），例如：1200,4,88,32",
            `${current.points},${current.level},${current.followers},${current.following}`
        )
        if (!input) return
        const [pointsText, levelText, followersText, followingText] = input.split(",")
        const points = Number(pointsText)
        const level = Number(levelText)
        const followers = Number(followersText)
        const following = Number(followingText)
        if (![points, level, followers, following].every((item) => Number.isFinite(item) && item >= 0)) {
            setActionNotice("权益参数无效，请按：积分,等级,粉丝,关注 输入")
            return
        }
        void runAdminAction(
            () => apiClient.adminUpdateUser(userId, { points, level, followers, following }),
            `已更新 ${userName} 的权益参数`
        )
    }

    const editActivityDescription = (item: ActivityEntity) => {
        const next = window.prompt("编辑活动介绍", item.description || "")
        if (next === null) return
        void runAdminAction(() => apiClient.adminUpdateActivity(item.id, { description: next }), `已更新活动介绍：${item.title}`)
    }

    const editActivityRules = (item: ActivityEntity) => {
        const next = window.prompt("编辑活动规则（用 | 分隔多条）", (item.rules ?? []).join(" | "))
        if (next === null) return
        const rules = next.split("|").map((rule) => rule.trim()).filter(Boolean)
        void runAdminAction(() => apiClient.adminUpdateActivity(item.id, { rules }), `已更新活动规则：${item.title}`)
    }

    const editActivityTimeline = (item: ActivityEntity) => {
        const initial = (item.timeline ?? []).map((line) => `${line.time}:${line.content}`).join(" | ")
        const next = window.prompt("编辑活动流程（格式：时间:内容，用 | 分隔）", initial)
        if (next === null) return
        const timeline = next
            .split("|")
            .map((row) => row.trim())
            .filter(Boolean)
            .map((row) => {
                const [time, ...contentParts] = row.split(":")
                return {
                    time: (time || "").trim(),
                    content: contentParts.join(":").trim(),
                }
            })
            .filter((row) => row.time || row.content)

        void runAdminAction(() => apiClient.adminUpdateActivity(item.id, { timeline }), `已更新活动流程：${item.title}`)
    }

    return (
        <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EFF4FF_40%,#F8FBF9_100%)] px-6 py-6 text-foreground">
            <div className="mx-auto max-w-[1440px] space-y-6">
                <section className="ios-glass overflow-hidden rounded-[2rem] border border-white/70 bg-white/75 p-6 shadow-[0_24px_50px_-34px_rgba(15,23,42,0.25)] backdrop-blur-xl">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#0A84FF]/10 px-3 py-1 text-[12px] font-semibold text-[#0A84FF]">
                                <Shield className="h-3.5 w-3.5" />
                                管理中心
                            </div>
                            <h1 className="text-[34px] font-bold leading-tight tracking-tight text-foreground">运营看板</h1>
                            <p className="mt-2 max-w-2xl text-[14px] leading-6 text-muted-foreground">登录账号：{ADMIN_USERNAME}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => void syncGovernance()}
                                className="ios-press inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[12px] text-muted-foreground ring-1 ring-black/[0.04]"
                            >
                                <RefreshCw className="h-3.5 w-3.5 text-[#0A84FF]" />
                                {snapshotLoading ? "刷新中" : "刷新全域数据"}
                            </button>
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("activities")}
                                className="ios-press inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.04]"
                            >
                                <Database className="h-3.5 w-3.5 text-[#0A84FF]" />
                                内容库 {totalActivities}
                            </button>
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("messages")}
                                className="ios-press inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.04]"
                            >
                                <MessageCircle className="h-3.5 w-3.5 text-[#34C759]" />
                                未读消息 {unreadMessages}
                            </button>
                            <button
                                type="button"
                                onClick={focusPendingSection}
                                className="ios-press inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.04]"
                            >
                                <CalendarDays className="h-3.5 w-3.5 text-[#FF9F0A]" />
                                待审核 {pendingAudit}
                            </button>
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("users")}
                                className="ios-press inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.04]"
                            >
                                <Users className="h-3.5 w-3.5 text-[#AF52DE]" />
                                用户 {adminSnapshot?.metrics.users ?? 0}
                            </button>
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("messages")}
                                className="ios-press inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.04]"
                            >
                                <MessageCircle className="h-3.5 w-3.5 text-[#FF3B30]" />
                                全量消息 {adminSnapshot?.metrics.messages ?? 0}
                            </button>
                            <button
                                type="button"
                                onClick={onLogout}
                                className="ios-press inline-flex h-8 items-center gap-1 rounded-full bg-[#111]/90 px-3 text-[12px] font-medium text-white"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                退出
                            </button>
                        </div>
                    </div>
                </section>

                {actionNotice && (
                    <section className="rounded-[1rem] border border-[#0A84FF]/20 bg-[#0A84FF]/5 px-4 py-3 text-[13px] text-[#1453A0]">
                        {actionNotice}
                    </section>
                )}

                <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <button
                        type="button"
                        onClick={() => focusConsoleTab("activities")}
                        className="ios-glass rounded-[1.6rem] bg-white/82 p-4 text-left ring-1 ring-black/[0.04]"
                    >
                        <p className="text-[12px] text-muted-foreground">活动总量</p>
                        <p className="mt-2 text-[30px] font-bold text-foreground">{totalActivities}</p>
                        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]">
                            <Activity className="h-3.5 w-3.5" />
                            内容库
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={focusPendingSection}
                        className="ios-glass rounded-[1.6rem] bg-white/82 p-4 text-left ring-1 ring-black/[0.04]"
                    >
                        <p className="text-[12px] text-muted-foreground">待审核</p>
                        <p className="mt-2 text-[30px] font-bold text-[#0A84FF]">{pendingAudit}</p>
                        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]">
                            <Clock3 className="h-3.5 w-3.5" />
                            优先处理
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => focusConsoleTab("activities")}
                        className="ios-glass rounded-[1.6rem] bg-white/82 p-4 text-left ring-1 ring-black/[0.04]"
                    >
                        <p className="text-[12px] text-muted-foreground">已通过</p>
                        <p className="mt-2 text-[30px] font-bold text-[#34C759]">{approvedCount}</p>
                        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#34C759]/10 px-2.5 py-1 text-[11px] text-[#248A46]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            审核通过
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => focusConsoleTab("records")}
                        className="ios-glass rounded-[1.6rem] bg-white/82 p-4 text-left ring-1 ring-black/[0.04]"
                    >
                        <p className="text-[12px] text-muted-foreground">草稿 / 驳回</p>
                        <p className="mt-2 text-[30px] font-bold text-[#FF3B30]">{draftCount + rejectedCount}</p>
                        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#FF3B30]/10 px-2.5 py-1 text-[11px] text-[#C4251C]">
                            <XCircle className="h-3.5 w-3.5" />
                            待整理
                        </div>
                    </button>
                </section>

                <section id="admin-pending-review" className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
                    <div className="ios-glass rounded-[1.6rem] bg-white/82 p-5 ring-1 ring-black/[0.04]">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-[16px] font-semibold text-foreground">待审核内容</h2>
                                <p className="mt-1 text-[12px] text-muted-foreground">管理员：{ADMIN_USERNAME}</p>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#0A84FF]/10 px-3 py-1 text-[12px] text-[#0A84FF]">
                                <BadgeCheck className="h-3.5 w-3.5" />
                                审核流
                            </span>
                        </div>

                        {(pendingTaskCards.length > 0 ? pendingTaskCards : allActivities.filter((item) => item.status === "pending").map((activity) => ({ taskId: "", activity }))).length > 0 ? (
                            <div className="space-y-2.5">
                                {(pendingTaskCards.length > 0 ? pendingTaskCards : allActivities.filter((item) => item.status === "pending").map((activity) => ({ taskId: "", activity }))).map(({ taskId, activity }) => {
                                    const detailHref = taskId ? `/admin/review-tasks/${taskId}` : `/admin/activities/${activity.id}`
                                    return (
                                        <div key={`${taskId || "activity"}-${activity.id}`} className="flex items-center justify-between rounded-[1.05rem] bg-black/[0.03] px-4 py-3">
                                            <div className="min-w-0">
                                                <Link href={detailHref} className="truncate text-[14px] font-semibold text-foreground underline-offset-4 hover:underline">
                                                    {activity.title}
                                                </Link>
                                                <p className="truncate text-[12px] text-muted-foreground">{(activity as ActivityEntity & { organizationName?: string }).organizationName || activity.organization?.name || "未知主办方"} · {activity.date} {activity.time}</p>
                                            </div>
                                            <div className="ml-3 flex items-center gap-2">
                                                <Link
                                                    href={detailHref}
                                                    className="rounded-lg bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] font-medium text-[#0A84FF]"
                                                >
                                                    详情
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!taskId) return
                                                        void runAdminAction(() => apiClient.approveReviewTask(taskId, "管理员通过"), `已通过审核：${activity.title}`)
                                                    }}
                                                    disabled={!taskId}
                                                    className="rounded-lg bg-[#34C759]/10 px-2.5 py-1 text-[11px] font-medium text-[#248A46]"
                                                >
                                                    通过
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!taskId) return
                                                        void runAdminAction(() => apiClient.rejectReviewTask(taskId, "管理员驳回"), `已驳回：${activity.title}`)
                                                    }}
                                                    disabled={!taskId}
                                                    className="rounded-lg bg-[#FF3B30]/10 px-2.5 py-1 text-[11px] font-medium text-[#C4251C]"
                                                >
                                                    驳回
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="rounded-[1rem] bg-black/[0.03] p-4 text-[13px] text-muted-foreground">当前没有待处理审核任务。</div>
                        )}
                    </div>

                    <div className="ios-glass rounded-[1.6rem] bg-white/82 p-5 ring-1 ring-black/[0.04]">
                        <h2 className="mb-4 text-[16px] font-semibold text-foreground">最近更新</h2>
                        <div className="space-y-3">
                            {(latestActivities.length > 0 ? latestActivities : allActivities.slice(0, 5)).map((item) => (
                                <div key={item.id} className="rounded-[1rem] bg-white/80 p-4 ring-1 ring-black/[0.04]">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="truncate text-[14px] font-semibold text-foreground">{item.title}</p>
                                            <p className="mt-1 text-[12px] text-muted-foreground">{(item as ActivityEntity & { organizationName?: string }).organizationName || item.organization?.name || "未知主办方"} · {item.category}</p>
                                        </div>
                                        <span className="rounded-full bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]">{item.status}</span>
                                    </div>
                                    <div className="mt-3 flex items-center justify-between text-[12px] text-muted-foreground">
                                        <span>{item.date} {item.time}</span>
                                        <Link href={`/admin/activities/${item.id}`} className="inline-flex items-center gap-1 rounded-full bg-[#0A84FF]/10 px-2.5 py-1 text-[#0A84FF]">
                                            <Users className="h-3.5 w-3.5" />
                                            {item.participants}/{item.maxParticipants} · 详情
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
                    <div className="ios-glass rounded-[1.6rem] bg-white/82 p-5 ring-1 ring-black/[0.04]">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-[16px] font-semibold text-foreground">发布状态分布</h2>
                            <BarChart3 className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="h-[320px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={statusData} dataKey="value" nameKey="name" outerRadius={110} innerRadius={64}>
                                        {statusData.map((entry) => (
                                            <Cell key={entry.name} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {statusData.map((item) => (
                                <div key={item.name} className="flex items-center justify-between rounded-[0.95rem] bg-black/[0.03] px-3 py-2 text-[12px]">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className={`h-2.5 w-2.5 rounded-full ${dotColorClassMap[item.name] ?? "bg-[#8E8E93]"}`} />
                                        {item.name}
                                    </span>
                                    <span className="font-semibold">{item.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="ios-glass rounded-[1.6rem] bg-white/82 p-5 ring-1 ring-black/[0.04]">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-[16px] font-semibold text-foreground">活动分类统计</h2>
                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="h-[320px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={categoryData} margin={{ left: 0, right: 12, top: 8, bottom: 8 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#E5ECF5" />
                                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={54} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                                    <Tooltip />
                                    <Bar dataKey="count" radius={[8, 8, 0, 0]} fill="#0A84FF" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </section>

                <section id="admin-god-console" className="ios-glass rounded-[1.6rem] bg-white/82 p-5 ring-1 ring-black/[0.04]">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-[18px] font-semibold text-foreground">上帝控制台</h2>
                            <p className="mt-1 text-[12px] text-muted-foreground">全量可视、全量可控：用户、活动、消息、全链路记录。</p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#AF52DE]/10 px-3 py-1 text-[12px] text-[#7A3FB8]">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            God Mode
                        </span>
                    </div>

                    <div className="mb-4 flex flex-wrap gap-2">
                        {[
                            { key: "users", label: `用户宇宙 (${allUsers.length})` },
                            { key: "activities", label: `活动宇宙 (${allActivities.length})` },
                            { key: "messages", label: `消息宇宙 (${allMessages.length})` },
                            { key: "records", label: "全链路记录" },
                        ].map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setActiveConsoleTab(item.key as "users" | "activities" | "messages" | "records")}
                                className={activeConsoleTab === item.key
                                    ? "rounded-full bg-[#0A84FF]/15 px-3 py-1 text-[12px] font-semibold text-[#0A84FF]"
                                    : "rounded-full bg-black/[0.04] px-3 py-1 text-[12px] text-muted-foreground"
                                }
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {activeConsoleTab === "users" && (
                        <div className="space-y-2.5">
                            {allUsers.slice(0, 16).map((user) => (
                                <div key={user.id} className="rounded-[1rem] bg-black/[0.03] p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <p className="text-[14px] font-semibold text-foreground">{user.name}</p>
                                            <p className="text-[12px] text-muted-foreground">{user.account || "无账号"} · {user.role} · Lv.{user.level} · {user.points} 积分</p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminUpdateUser(user.id, { role: "reviewer" }), `已将 ${user.name} 设为审核员`)}
                                                className="rounded-lg bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]"
                                            >
                                                设审核员
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminUpdateUser(user.id, { role: "org_admin" }), `已将 ${user.name} 设为官方账号`)}
                                                className="rounded-lg bg-[#34C759]/10 px-2.5 py-1 text-[11px] text-[#248A46]"
                                            >
                                                设官方
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminUpdateUser(user.id, { role: "super_admin" }), `已将 ${user.name} 设为超级管理员`)}
                                                className="rounded-lg bg-[#AF52DE]/10 px-2.5 py-1 text-[11px] text-[#7A3FB8]"
                                            >
                                                设超管
                                            </button>
                                            <Link
                                                href={`/admin/users/${user.id}`}
                                                className="rounded-lg bg-black/[0.08] px-2.5 py-1 text-[11px] text-foreground"
                                            >
                                                用户详情
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminUpdateUser(user.id, { points: Math.max(0, user.points + 100) }), `已给 ${user.name} 增加 100 积分`)}
                                                className="rounded-lg bg-[#FF9F0A]/10 px-2.5 py-1 text-[11px] text-[#A35E00]"
                                            >
                                                +100 积分
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => editUserGovernance(user.id, user.name, {
                                                    points: user.points,
                                                    level: user.level,
                                                    followers: user.followers,
                                                    following: user.following,
                                                })}
                                                className="rounded-lg bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]"
                                            >
                                                编辑权益
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminResetUserPassword(user.id), `已重置 ${user.name} 密码为 123456`)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-[#AF52DE]/10 px-2.5 py-1 text-[11px] text-[#7A3FB8]"
                                            >
                                                <KeyRound className="h-3 w-3" />
                                                重置密码
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (!window.confirm(`确定要删除用户 ${user.name} 吗？此操作会清理该用户的报名、收藏、消息和评价记录。`)) {
                                                        return
                                                    }
                                                    void runAdminAction(() => apiClient.adminDeleteUser(user.id), `已删除用户：${user.name}`)
                                                }}
                                                className="inline-flex items-center gap-1 rounded-lg bg-[#FF3B30]/10 px-2.5 py-1 text-[11px] text-[#C4251C]"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                删除用户
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeConsoleTab === "activities" && (
                        <div className="space-y-2.5">
                            {allActivities.slice(0, 16).map((item) => (
                                <div key={item.id} className="rounded-[1rem] bg-black/[0.03] p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate text-[14px] font-semibold text-foreground">{item.title}</p>
                                            <p className="truncate text-[12px] text-muted-foreground">{item.organizationName || item.organization?.name} · {item.status} · {item.date} {item.time}</p>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <Link
                                                href={`/admin/activities/${item.id}`}
                                                className="rounded-lg bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]"
                                            >
                                                活动详情
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminUpdateActivity(item.id, { status: "published" }), `活动已发布：${item.title}`)}
                                                className="rounded-lg bg-[#34C759]/10 px-2.5 py-1 text-[11px] text-[#248A46]"
                                            >
                                                发布
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminUpdateActivity(item.id, { status: "pending" }), `活动已改为待审核：${item.title}`)}
                                                className="rounded-lg bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]"
                                            >
                                                待审
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminUpdateActivity(item.id, { status: "rejected" }), `活动已驳回：${item.title}`)}
                                                className="rounded-lg bg-[#FF3B30]/10 px-2.5 py-1 text-[11px] text-[#C4251C]"
                                            >
                                                驳回
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminDeleteActivity(item.id), `活动已删除：${item.title}`)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-black/[0.08] px-2.5 py-1 text-[11px] text-foreground"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                删除
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => editActivityDescription(item)}
                                                className="rounded-lg bg-[#0A84FF]/10 px-2.5 py-1 text-[11px] text-[#0A84FF]"
                                            >
                                                编辑介绍
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => editActivityRules(item)}
                                                className="rounded-lg bg-[#FF9F0A]/10 px-2.5 py-1 text-[11px] text-[#A35E00]"
                                            >
                                                编辑规则
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => editActivityTimeline(item)}
                                                className="rounded-lg bg-[#AF52DE]/10 px-2.5 py-1 text-[11px] text-[#7A3FB8]"
                                            >
                                                编辑流程
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeConsoleTab === "messages" && (
                        <div className="space-y-3">
                            <div className="rounded-[1rem] bg-black/[0.03] p-3">
                                <p className="mb-2 text-[13px] font-semibold text-foreground">广播消息</p>
                                <div className="grid gap-2 md:grid-cols-[160px_1fr]">
                                    <select
                                        aria-label="广播目标用户"
                                        title="广播目标用户"
                                        value={broadcastTargetUserId}
                                        onChange={(event) => setBroadcastTargetUserId(event.target.value)}
                                        className="h-9 rounded-lg border border-black/[0.08] bg-white px-2 text-[12px]"
                                    >
                                        <option value="all">全体用户</option>
                                        {allUsers.slice(0, 50).map((user) => (
                                            <option key={user.id} value={user.id}>{user.name}</option>
                                        ))}
                                    </select>
                                    <input
                                        value={broadcastTitle}
                                        onChange={(event) => setBroadcastTitle(event.target.value)}
                                        placeholder="消息标题"
                                        className="h-9 rounded-lg border border-black/[0.08] bg-white px-3 text-[12px]"
                                    />
                                </div>
                                <textarea
                                    value={broadcastContent}
                                    onChange={(event) => setBroadcastContent(event.target.value)}
                                    placeholder="消息内容"
                                    className="mt-2 min-h-20 w-full rounded-lg border border-black/[0.08] bg-white px-3 py-2 text-[12px]"
                                />
                                <button
                                    type="button"
                                    onClick={() => void runAdminAction(
                                        () => apiClient.adminBroadcastMessage({
                                            userId: broadcastTargetUserId === "all" ? undefined : broadcastTargetUserId,
                                            type: "system",
                                            title: broadcastTitle || "系统通知",
                                            content: broadcastContent || "管理员广播消息",
                                        }),
                                        "广播消息已发送"
                                    )}
                                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#0A84FF]/10 px-3 py-1.5 text-[12px] font-medium text-[#0A84FF]"
                                >
                                    <Send className="h-3.5 w-3.5" />
                                    发送广播
                                </button>
                            </div>

                            <div className="space-y-2.5">
                                {allMessages.slice(0, 18).map((item) => (
                                    <div key={item.id} className="rounded-[1rem] bg-black/[0.03] p-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-[13px] font-semibold text-foreground">{item.title}</p>
                                                <p className="truncate text-[12px] text-muted-foreground">{item.userName || "未知用户"} · {item.type} · {item.read ? "已读" : "未读"}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => void runAdminAction(() => apiClient.adminDeleteMessage(item.id), `消息已删除：${item.title}`)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-black/[0.08] px-2.5 py-1 text-[11px] text-foreground"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                删除
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeConsoleTab === "records" && (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("activities")}
                                className="rounded-[1rem] bg-black/[0.03] p-3 text-left"
                            >
                                <p className="text-[12px] text-muted-foreground">发布记录</p>
                                <p className="mt-1 text-[20px] font-bold text-foreground">{allPublishes.length}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("activities")}
                                className="rounded-[1rem] bg-black/[0.03] p-3 text-left"
                            >
                                <p className="text-[12px] text-muted-foreground">报名记录</p>
                                <p className="mt-1 text-[20px] font-bold text-foreground">{allRegistrations.length}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("users")}
                                className="rounded-[1rem] bg-black/[0.03] p-3 text-left"
                            >
                                <p className="text-[12px] text-muted-foreground">收藏记录</p>
                                <p className="mt-1 text-[20px] font-bold text-foreground">{allFavorites.length}</p>
                            </button>
                            <button
                                type="button"
                                onClick={() => focusConsoleTab("users")}
                                className="rounded-[1rem] bg-black/[0.03] p-3 text-left"
                            >
                                <p className="text-[12px] text-muted-foreground">评价记录</p>
                                <p className="mt-1 text-[20px] font-bold text-foreground">{allReviews.length}</p>
                            </button>
                        </div>
                    )}
                </section>

                <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
                    <div className="ios-glass rounded-[1.6rem] bg-white/82 p-5 ring-1 ring-black/[0.04]">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-[16px] font-semibold text-foreground">官方资料修改审核</h2>
                            <span className="rounded-full bg-[#FFB020]/15 px-2.5 py-1 text-[11px] font-medium text-[#A35E00]">
                                待处理 {pendingProfileRequests.length}
                            </span>
                        </div>

                        {pendingProfileRequests.length === 0 ? (
                            <div className="rounded-[1rem] bg-black/[0.03] p-4 text-[13px] text-muted-foreground">暂无官方账号待审核资料变更。</div>
                        ) : (
                            <div className="space-y-3">
                                {pendingProfileRequests.map((item) => (
                                    <div key={item.id} className="rounded-[1rem] bg-black/[0.03] p-3">
                                        <p className="text-[14px] font-semibold text-foreground">{item.userName}</p>
                                        <p className="mt-1 text-[12px] text-muted-foreground">昵称：{item.oldName} → {item.newName}</p>
                                        <p className="text-[12px] text-muted-foreground">标签：{item.oldTagline || "无"} → {item.newTagline || "无"}</p>
                                        <div className="mt-3 grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    try {
                                                        await reviewProfileChangeRequestRemote({ requestId: item.id, approved: false, reason: "资料不符合规范" })
                                                    } catch {
                                                        reviewProfileChangeRequest({ requestId: item.id, approved: false, reason: "资料不符合规范" })
                                                    }
                                                    await syncGovernance()
                                                }}
                                                className="rounded-lg bg-[#FF3B30]/10 py-2 text-[12px] font-medium text-[#C4251C]"
                                            >
                                                驳回并通知
                                            </button>
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    try {
                                                        await reviewProfileChangeRequestRemote({ requestId: item.id, approved: true })
                                                    } catch {
                                                        reviewProfileChangeRequest({ requestId: item.id, approved: true })
                                                    }
                                                    await syncGovernance()
                                                }}
                                                className="rounded-lg bg-[#34C759]/10 py-2 text-[12px] font-medium text-[#248A46]"
                                            >
                                                通过并生效
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="ios-glass rounded-[1.6rem] bg-white/82 p-5 ring-1 ring-black/[0.04]">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-[16px] font-semibold text-foreground">用户资料变更提示</h2>
                            <span className="text-[12px] text-muted-foreground">个人账号仅提示，不拦截</span>
                        </div>

                        {adminLogs.length === 0 ? (
                            <div className="rounded-[1rem] bg-black/[0.03] p-4 text-[13px] text-muted-foreground">暂无变更记录。</div>
                        ) : (
                            <div className="space-y-2.5">
                                {adminLogs.slice(0, 8).map((item) => (
                                    <div key={item.id} className="rounded-[0.95rem] bg-black/[0.03] px-3 py-2.5">
                                        <p className="text-[13px] font-medium text-foreground">{item.action}</p>
                                        <p className="mt-0.5 text-[12px] text-muted-foreground">{item.userName}</p>
                                        <p className="mt-0.5 text-[12px] text-muted-foreground">{item.fromValue} → {item.toValue}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    )
}

export default function AdminPage() {
    const [isChecking, setIsChecking] = useState(true)
    const [isAuthenticated, setIsAuthenticated] = useState(false)

    useEffect(() => {
        const existing = window.localStorage.getItem(ADMIN_SESSION_KEY)
        const authRaw = window.localStorage.getItem(ADMIN_AUTH_SESSION_KEY)
        let hasToken = false
        if (authRaw) {
            try {
                const parsed = JSON.parse(authRaw) as { accessToken?: string }
                hasToken = Boolean(parsed.accessToken)
            } catch {
                hasToken = false
            }
        }

        const validSession = existing === "ok" && hasToken
        if (!validSession) {
            window.localStorage.removeItem(ADMIN_SESSION_KEY)
            window.localStorage.removeItem(ADMIN_AUTH_SESSION_KEY)
        }

        setIsAuthenticated(validSession)
        setIsChecking(false)
    }, [])

    const handleLogout = () => {
        window.localStorage.removeItem(ADMIN_SESSION_KEY)
        window.localStorage.removeItem(ADMIN_AUTH_SESSION_KEY)
        setIsAuthenticated(false)
    }

    if (isChecking) {
        return <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)]" />
    }

    if (!isAuthenticated) {
        return <AdminLogin onSuccess={() => setIsAuthenticated(true)} />
    }

    return <AdminDashboard onLogout={handleLogout} />
}
