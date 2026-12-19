"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, CheckCircle2, FileText, XCircle } from "lucide-react"
import { ApiRequestError, apiClient } from "@/lib/api-client"

type AdminSnapshot = Awaited<ReturnType<typeof apiClient.getAdminSnapshot>>

export default function AdminReviewTaskDetailPage() {
    const params = useParams<{ id: string }>()
    const taskId = Array.isArray(params.id) ? params.id[0] : params.id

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

    const safeTasks = useMemo(() => (snapshot?.reviewTasks ?? []).filter(Boolean), [snapshot])
    const safeActivities = useMemo(() => (snapshot?.activities ?? []).filter(Boolean), [snapshot])
    const safeUsers = useMemo(() => (snapshot?.users ?? []).filter(Boolean), [snapshot])

    const task = useMemo(() => safeTasks.find((item) => item.id === taskId) ?? null, [safeTasks, taskId])
    const activity = useMemo(() => {
        if (!task) return null
        return safeActivities.find((item) => item.id === task.activityId) ?? null
    }, [safeActivities, task])
    const submitter = useMemo(() => {
        if (!task) return null
        return safeUsers.find((item) => item.id === task.submitterId) ?? null
    }, [safeUsers, task])

    const approveTask = async () => {
        if (!task) return
        const remark = typeof window === "undefined" ? "" : (window.prompt("通过备注（可选）", "管理员通过") || "")
        try {
            await apiClient.approveReviewTask(task.id, remark)
            setNotice("审核已通过")
            await loadSnapshot()
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "审核失败")
        }
    }

    const rejectTask = async () => {
        if (!task) return
        const reason = typeof window === "undefined" ? "" : (window.prompt("驳回原因", "资料不完整") || "资料不完整")
        try {
            await apiClient.rejectReviewTask(task.id, reason)
            setNotice("审核已驳回")
            await loadSnapshot()
        } catch (error) {
            setNotice(error instanceof Error ? error.message : "审核失败")
        }
    }

    if (loading) {
        return <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] p-6 text-sm text-muted-foreground">加载中...</div>
    }

    if (!task) {
        return (
            <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] p-6">
                <Link href="/admin" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.05]">
                    <ArrowLeft className="h-3.5 w-3.5" />
                    返回管理首页
                </Link>
                <div className="mt-4 rounded-xl bg-white/80 p-4 ring-1 ring-black/[0.05]">
                    <p className="text-[14px] font-semibold text-foreground">审核任务不存在</p>
                    {notice && <p className="mt-1 text-[12px] text-muted-foreground">{notice}</p>}
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[linear-gradient(180deg,#F7FAFF_0%,#EEF4FF_44%,#F8FBF9_100%)] px-6 py-6 text-foreground">
            <div className="mx-auto max-w-[980px] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link href="/admin" className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] text-muted-foreground ring-1 ring-black/[0.05]">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            返回管理首页
                        </Link>
                        {activity && (
                            <Link href={`/admin/activities/${activity.id}`} className="rounded-full bg-[#0A84FF]/10 px-3 py-1 text-[12px] text-[#0A84FF]">
                                查看活动详情
                            </Link>
                        )}
                        {submitter && (
                            <Link href={`/admin/users/${submitter.id}`} className="rounded-full bg-[#AF52DE]/10 px-3 py-1 text-[12px] text-[#7A3FB8]">
                                查看提交人详情
                            </Link>
                        )}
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
                    <h1 className="text-[22px] font-bold">审核任务详情</h1>
                    <div className="mt-3 grid gap-2 text-[13px] text-muted-foreground">
                        <p>任务 ID: {task.id}</p>
                        <p>状态: {task.status}</p>
                        <p>提交时间: {task.createdAt}</p>
                        <p>更新时间: {task.updatedAt}</p>
                        <p>提交人 ID: {task.submitterId}</p>
                        <p>备注: {task.remark || "无"}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => void approveTask()}
                            disabled={task.status === "approved"}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#34C759]/10 px-3 py-1.5 text-[12px] text-[#248A46]"
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            审核通过
                        </button>
                        <button
                            type="button"
                            onClick={() => void rejectTask()}
                            disabled={task.status === "rejected"}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FF3B30]/10 px-3 py-1.5 text-[12px] text-[#C4251C]"
                        >
                            <XCircle className="h-3.5 w-3.5" />
                            审核驳回
                        </button>
                    </div>
                </section>

                {activity && (
                    <section className="rounded-2xl bg-white/80 p-5 ring-1 ring-black/[0.05]">
                        <h2 className="text-[16px] font-semibold">待审核活动</h2>
                        <p className="mt-2 text-[14px] font-medium">{activity.title}</p>
                        <p className="mt-1 text-[12px] text-muted-foreground">{activity.organizationName || activity.organization?.name || "未知主办方"} · {activity.date} {activity.time}</p>
                        <p className="mt-1 text-[12px] text-muted-foreground">{activity.location}</p>
                        <p className="mt-2 text-[12px] text-muted-foreground">{activity.description || "暂无介绍"}</p>

                        {activity.proposalFile && (
                            <a
                                href={activity.proposalFile}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-3 inline-flex items-center gap-1 rounded-lg bg-[#AF52DE]/10 px-3 py-1.5 text-[12px] text-[#7A3FB8]"
                            >
                                <FileText className="h-3.5 w-3.5" />
                                查看策划案
                            </a>
                        )}

                        {(activity.timeline?.length || activity.rules?.length) ? (
                            <div className="mt-4 grid gap-3 lg:grid-cols-2">
                                <div className="rounded-lg bg-black/[0.03] p-3 text-[12px]">
                                    <p className="mb-2 font-semibold text-foreground">活动流程</p>
                                    {(activity.timeline ?? []).length === 0 && <p className="text-muted-foreground">暂无流程</p>}
                                    {(activity.timeline ?? []).map((line, index) => (
                                        <p key={`${line.time}-${index}`} className="text-muted-foreground">{line.time} · {line.content}</p>
                                    ))}
                                </div>
                                <div className="rounded-lg bg-black/[0.03] p-3 text-[12px]">
                                    <p className="mb-2 font-semibold text-foreground">活动规则</p>
                                    {(activity.rules ?? []).length === 0 && <p className="text-muted-foreground">暂无规则</p>}
                                    {(activity.rules ?? []).map((rule, index) => (
                                        <p key={`${rule}-${index}`} className="text-muted-foreground">- {rule}</p>
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </section>
                )}
            </div>
        </div>
    )
}
