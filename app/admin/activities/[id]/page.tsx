"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, FileText, UserRoundCheck, Users } from "lucide-react"
import { ApiRequestError, apiClient } from "@/lib/api-client"

type AdminSnapshot = Awaited<ReturnType<typeof apiClient.getAdminSnapshot>>

type ActivityStatus = "published" | "pending" | "rejected"

export default function AdminActivityDetailPage() {
    const params = useParams<{ id: string }>()
    const activityId = Array.isArray(params.id) ? params.id[0] : params.id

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

    const safeActivities = useMemo(() => (snapshot?.activities ?? []).filter(Boolean), [snapshot])
    const safeTasks = useMemo(() => (snapshot?.reviewTasks ?? []).filter(Boolean), [snapshot])
    const safePublishes = useMemo(() => (snapshot?.publishes ?? []).filter(Boolean), [snapshot])
    const safeRegistrations = useMemo(() => (snapshot?.registrations ?? []).filter(Boolean), [snapshot])

    const activity = useMemo(
        () => safeActivities.find((item) => item.id === activityId) ?? null,
        [safeActivities, activityId]
    )

    const taskList = useMemo(
        () => safeTasks.filter((item) => item.activityId === activityId),
        [safeTasks, activityId]
    )
    const publishList = useMemo(
        () => safePublishes.filter((item) => item.activityId === activityId),
        [safePublishes, activityId]
    )
    const registrationList = useMemo(
        () => safeRegistrations.filter((item) => item.activityId === activityId),
        [safeRegistrations, activityId]
    )

    const updateStatus = async (status: ActivityStatus) => {
        if (!activity) return
        try {
            await apiClient.adminUpdateActivity(activity.id, { status })
            setNotice(`已将活动状态更新为 ${status}`)
            await loadSnapshot()
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "更新失败")
        }
    }

    if (loading) {
        return <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] p-6 text-sm text-muted-foreground">加载中...</div>
    }

    if (!activity) {
        return (
            <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] p-6">
                <Link href="/admin" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.05]">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    返回管理首页
                </Link>
                <div className="mt-4 rounded-xl bg-white/80 p-4 ring-1 ring-black/[0.05]">
                    <p className="text-[14px] font-semibold text-foreground">活动不存在</p>
                    {notice && <p className="mt-1 text-[12px] text-muted-foreground">{notice}</p>}
                </div>
            </div>
        )
    }

    const approvedCount = registrationList.filter((item) => item.status === "approved").length
    const pendingCount = registrationList.filter((item) => item.status === "pending").length

    return (
        <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] px-6 py-6 text-foreground">
            <div className="mx-auto max-w-[1200px] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link href="/admin" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.05]">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            返回管理首页
                        </Link>
                        <Link href={`/activities/${activity.id}`} className="rounded-full bg-[#0A84FF]/10 px-3 py-1 text-[12px] text-[#0A84FF]">
                            查看前台详情
                        </Link>
                    </div>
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
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                            <h1 className="text-[24px] font-bold">{activity.title}</h1>
                            <p className="mt-1 text-[13px] text-muted-foreground">{activity.organizationName || activity.organization?.name || "未知主办方"} · {activity.category}</p>
                            <p className="mt-1 text-[13px] text-muted-foreground">{activity.date} {activity.time} · {activity.location}</p>
                            <p className="mt-1 text-[13px] text-muted-foreground">状态: {activity.status}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[12px]">
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">报名 {registrationList.length}</div>
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">通过 {approvedCount}</div>
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">待处理 {pendingCount}</div>
                            <div className="rounded-xl bg-black/[0.03] px-3 py-2">审核任务 {taskList.length}</div>
                        </div>
                    </div>

                    <div className="mt-4 rounded-xl bg-black/[0.03] p-3">
                        <p className="mb-2 text-[13px] font-semibold">活动介绍</p>
                        <p className="text-[13px] text-muted-foreground">{activity.description || "暂无"}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" onClick={() => void updateStatus("pending")} className="rounded-lg bg-[#0A84FF]/10 px-3 py-1.5 text-[12px] text-[#0A84FF]">设为待审核</button>
                        <button type="button" onClick={() => void updateStatus("published")} className="rounded-lg bg-[#34C759]/10 px-3 py-1.5 text-[12px] text-[#248A46]">设为已发布</button>
                        <button type="button" onClick={() => void updateStatus("rejected")} className="rounded-lg bg-[#FF3B30]/10 px-3 py-1.5 text-[12px] text-[#C4251C]">设为驳回</button>
                        {activity.proposalFile && (
                            <a href={activity.proposalFile} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#AF52DE]/10 px-3 py-1.5 text-[12px] text-[#7A3FB8]">
                                <FileText className="h-3.5 w-3.5" />
                                查看策划案
                            </a>
                        )}
                    </div>
                </section>

                <section className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                        <p className="mb-3 inline-flex items-center gap-1 text-[15px] font-semibold"><Users className="h-4 w-4" />参与用户 ({registrationList.length})</p>
                        <div className="space-y-2">
                            {registrationList.length === 0 && <p className="text-[12px] text-muted-foreground">暂无报名用户</p>}
                            {registrationList.map((item) => (
                                <div key={item.id} className="rounded-lg bg-black/[0.03] px-3 py-2 text-[12px]">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <p className="font-medium text-foreground">{item.userName || item.userId}</p>
                                            <p className="mt-0.5 text-muted-foreground">{item.status} · {item.createdAt}</p>
                                        </div>
                                        <Link href={`/admin/users/${item.userId}`} className="rounded-lg bg-[#0A84FF]/10 px-2.5 py-1 text-[#0A84FF]">
                                            用户详情
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                        <p className="mb-3 inline-flex items-center gap-1 text-[15px] font-semibold"><UserRoundCheck className="h-4 w-4" />待审核任务 ({taskList.length})</p>
                        <div className="space-y-2">
                            {taskList.length === 0 && <p className="text-[12px] text-muted-foreground">暂无审核任务</p>}
                            {taskList.map((item) => (
                                <Link key={item.id} href={`/admin/review-tasks/${item.id}`} className="block rounded-lg bg-black/[0.03] px-3 py-2 text-[12px] hover:bg-black/[0.06]">
                                    <p className="font-medium text-foreground">任务 {item.id}</p>
                                    <p className="mt-0.5 text-muted-foreground">{item.status} · 提交人 {item.submitterId}</p>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                    <p className="mb-3 text-[15px] font-semibold">发布记录 ({publishList.length})</p>
                    <div className="space-y-2">
                        {publishList.length === 0 && <p className="text-[12px] text-muted-foreground">暂无发布记录</p>}
                        {publishList.map((item) => (
                            <div key={item.id} className="rounded-lg bg-black/[0.03] px-3 py-2 text-[12px]">
                                <p className="font-medium text-foreground">{item.userName || item.userId}</p>
                                <p className="mt-0.5 text-muted-foreground">{item.status} · {item.submitTime}</p>
                                {item.feedback && <p className="mt-1 text-muted-foreground">反馈: {item.feedback}</p>}
                            </div>
                        ))}
                    </div>
                </section>

                {(activity.rules?.length || activity.timeline?.length) ? (
                    <section className="grid gap-4 lg:grid-cols-2">
                        <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                            <p className="mb-3 text-[15px] font-semibold">活动规则</p>
                            <div className="space-y-2 text-[12px] text-muted-foreground">
                                {(activity.rules ?? []).length === 0 && <p>暂无规则</p>}
                                {(activity.rules ?? []).map((rule, index) => (
                                    <p key={`${rule}-${index}`}>- {rule}</p>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                            <p className="mb-3 text-[15px] font-semibold">活动流程</p>
                            <div className="space-y-2 text-[12px] text-muted-foreground">
                                {(activity.timeline ?? []).length === 0 && <p>暂无流程</p>}
                                {(activity.timeline ?? []).map((line, index) => (
                                    <p key={`${line.time}-${index}`}>{line.time} · {line.content}</p>
                                ))}
                            </div>
                        </div>
                    </section>
                ) : null}
            </div>
        </div>
    )
}
