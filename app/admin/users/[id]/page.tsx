"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Shield, Star, Users } from "lucide-react"
import { ApiRequestError, apiClient } from "@/lib/api-client"

type AdminSnapshot = Awaited<ReturnType<typeof apiClient.getAdminSnapshot>>

type RoleValue = "user" | "org_admin" | "reviewer" | "super_admin"

const roleOptions: Array<{ value: RoleValue; label: string }> = [
    { value: "user", label: "普通用户" },
    { value: "org_admin", label: "官方账号" },
    { value: "reviewer", label: "审核员" },
    { value: "super_admin", label: "超级管理员" },
]

export default function AdminUserDetailPage() {
    const params = useParams<{ id: string }>()
    const userId = Array.isArray(params.id) ? params.id[0] : params.id

    const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null)
    const [loading, setLoading] = useState(true)
    const [notice, setNotice] = useState("")

    const loadSnapshot = async () => {
        try {
            setLoading(true)
            const result = await apiClient.getAdminSnapshot()
            setSnapshot(result)
            setNotice("")
        } catch (error) {
            if (error instanceof ApiRequestError && error.status === 401) {
                setNotice("管理员登录已失效，请返回管理首页重新登录。")
            } else {
                setNotice(error instanceof Error ? error.message : "加载失败")
            }
            setSnapshot(null)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        void loadSnapshot()
    }, [])

    const safeUsers = useMemo(() => (snapshot?.users ?? []).filter(Boolean), [snapshot])
    const safeActivities = useMemo(() => (snapshot?.activities ?? []).filter(Boolean), [snapshot])
    const safePublishes = useMemo(() => (snapshot?.publishes ?? []).filter(Boolean), [snapshot])
    const safeRegistrations = useMemo(() => (snapshot?.registrations ?? []).filter(Boolean), [snapshot])
    const safeMessages = useMemo(() => (snapshot?.messages ?? []).filter(Boolean), [snapshot])

    const user = useMemo(() => safeUsers.find((item) => item.id === userId) ?? null, [safeUsers, userId])
    const createdActivities = useMemo(
        () => safeActivities.filter((item) => item.organizer?.id === userId),
        [safeActivities, userId]
    )
    const publishRecords = useMemo(
        () => safePublishes.filter((item) => item.userId === userId),
        [safePublishes, userId]
    )
    const registrationRecords = useMemo(
        () => safeRegistrations.filter((item) => item.userId === userId),
        [safeRegistrations, userId]
    )
    const messageRecords = useMemo(
        () => safeMessages.filter((item) => item.userName === user?.name),
        [safeMessages, user?.name]
    )

    const updateRole = async (role: RoleValue) => {
        if (!user) return
        try {
            await apiClient.adminUpdateUser(user.id, { role })
            setNotice(`已将 ${user.name} 角色更新为 ${role}`)
            await loadSnapshot()
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "更新角色失败")
        }
    }

    if (loading) {
        return <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] p-6 text-sm text-muted-foreground">加载中...</div>
    }

    if (!user) {
        return (
            <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] p-6">
                <Link href="/admin" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.05]">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    返回管理首页
                </Link>
                <div className="mt-4 rounded-xl bg-white/80 p-4 ring-1 ring-black/[0.05]">
                    <p className="text-[14px] font-semibold text-foreground">用户不存在</p>
                    {notice && <p className="mt-1 text-[12px] text-muted-foreground">{notice}</p>}
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] px-6 py-6 text-foreground">
            <div className="mx-auto max-w-[1100px] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href="/admin" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.05]">
                        <ArrowLeft className="h-3.5 w-3.5" />
                        返回管理首页
                    </Link>
                    <button
                        type="button"
                        onClick={() => void loadSnapshot()}
                        className="rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.05]"
                    >
                        刷新
                    </button>
                </div>

                {notice && <div className="rounded-xl bg-[#0A84FF]/10 px-3 py-2 text-[12px] text-[#1453A0]">{notice}</div>}

                <section className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h1 className="text-[24px] font-bold">{user.name}</h1>
                            <p className="mt-1 text-[13px] text-muted-foreground">ID: {user.id}</p>
                            <p className="mt-1 text-[13px] text-muted-foreground">账号: {user.account || "无"} · OpenID: {user.openId || "无"}</p>
                            <p className="mt-1 text-[13px] text-muted-foreground">角色: {user.role}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[12px]">
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">积分 {user.points}</div>
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">等级 Lv.{user.level}</div>
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">粉丝 {user.followers}</div>
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">关注 {user.following}</div>
                        </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-black/[0.03] p-3">
                        <p className="mb-2 inline-flex items-center gap-1 text-[13px] font-semibold"><Shield className="h-3.5 w-3.5" />角色设置</p>
                        <div className="flex flex-wrap gap-2">
                            {roleOptions.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    onClick={() => void updateRole(item.value)}
                                    disabled={item.value === user.role}
                                    className={item.value === user.role
                                        ? "rounded-lg bg-[#34C759]/15 px-3 py-1.5 text-[12px] text-[#248A46]"
                                        : "rounded-lg bg-[#0A84FF]/10 px-3 py-1.5 text-[12px] text-[#0A84FF]"
                                    }
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                        <p className="mb-3 text-[15px] font-semibold">发起活动 ({createdActivities.length})</p>
                        <div className="space-y-2">
                            {createdActivities.length === 0 && <p className="text-[12px] text-muted-foreground">暂无发起活动</p>}
                            {createdActivities.map((item) => (
                                <Link key={item.id} href={`/admin/activities/${item.id}`} className="block rounded-lg bg-black/[0.03] px-3 py-2 text-[12px] hover:bg-black/[0.06]">
                                    <p className="font-medium text-foreground">{item.title}</p>
                                    <p className="mt-0.5 text-muted-foreground">{item.status} · {item.date} {item.time}</p>
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                        <p className="mb-3 inline-flex items-center gap-1 text-[15px] font-semibold"><Users className="h-4 w-4" />参与活动 ({registrationRecords.length})</p>
                        <div className="space-y-2">
                            {registrationRecords.length === 0 && <p className="text-[12px] text-muted-foreground">暂无报名记录</p>}
                            {registrationRecords.map((item) => (
                                <Link key={item.id} href={`/admin/activities/${item.activityId}`} className="block rounded-lg bg-black/[0.03] px-3 py-2 text-[12px] hover:bg-black/[0.06]">
                                    <p className="font-medium text-foreground">{item.activityTitle || item.activityId}</p>
                                    <p className="mt-0.5 text-muted-foreground">{item.status} · 报名时间 {item.createdAt}</p>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                        <p className="mb-3 inline-flex items-center gap-1 text-[15px] font-semibold"><Star className="h-4 w-4" />发布记录 ({publishRecords.length})</p>
                        <div className="space-y-2">
                            {publishRecords.length === 0 && <p className="text-[12px] text-muted-foreground">暂无发布记录</p>}
                            {publishRecords.map((item) => (
                                <Link key={item.id} href={`/admin/activities/${item.activityId}`} className="block rounded-lg bg-black/[0.03] px-3 py-2 text-[12px] hover:bg-black/[0.06]">
                                    <p className="font-medium text-foreground">{item.activityTitle || item.activityId}</p>
                                    <p className="mt-0.5 text-muted-foreground">{item.status} · {item.submitTime}</p>
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                        <p className="mb-3 text-[15px] font-semibold">消息记录 ({messageRecords.length})</p>
                        <div className="space-y-2">
                            {messageRecords.length === 0 && <p className="text-[12px] text-muted-foreground">暂无消息</p>}
                            {messageRecords.slice(0, 20).map((item) => (
                                <div key={item.id} className="rounded-lg bg-black/[0.03] px-3 py-2 text-[12px]">
                                    <p className="font-medium text-foreground">{item.title}</p>
                                    <p className="mt-0.5 text-muted-foreground">{item.type} · {item.read ? "已读" : "未读"}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    )
}
