"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCircle2, ClipboardCheck, XCircle } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import type { ReviewTask } from "@/lib/domain-types"

const DEMO_PENDING_AUDIT_ACTIVITY_ID = "fake-B106"

const READ_MESSAGES_STORAGE_KEY = "readMessageIds"

function getStorageSet(storageKey: string) {
    if (typeof window === "undefined") {
        return new Set<string>()
    }

    const raw = window.localStorage.getItem(storageKey)
    if (!raw) {
        return new Set<string>()
    }

    try {
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) {
            return new Set<string>()
        }
        return new Set(parsed.filter((item) => typeof item === "string"))
    } catch {
        return new Set<string>()
    }
}

function saveStorageSet(storageKey: string, value: Set<string>) {
    if (typeof window === "undefined") {
        return
    }
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(value)))
}

function AuditPageContent() {
    const searchParams = useSearchParams()
    const messageId = searchParams.get("messageId")
    const activityId = searchParams.get("activityId") || DEMO_PENDING_AUDIT_ACTIVITY_ID
    const [tasks, setTasks] = useState<ReviewTask[]>([])
    const [loading, setLoading] = useState(true)

    const currentTask = useMemo(
        () => tasks.find((item) => item.activityId === activityId) || tasks[0],
        [activityId, tasks]
    )
    const activity = currentTask?.activity

    const [auditStatus, setAuditStatus] = useState<"pending" | "approved" | "rejected">("pending")

    useEffect(() => {
        let mounted = true
        setLoading(true)
        apiClient.getReviewTasks()
            .then((list) => {
                if (!mounted) return
                setTasks(list)
                setAuditStatus("pending")
            })
            .catch(() => {
                if (!mounted) return
                setTasks([])
            })
            .finally(() => {
                if (!mounted) return
                setLoading(false)
            })
        return () => {
            mounted = false
        }
    }, [activityId])

    useEffect(() => {
        if (!messageId || typeof window === "undefined") {
            return
        }

        const readSet = getStorageSet(READ_MESSAGES_STORAGE_KEY)
        readSet.add(messageId)
        saveStorageSet(READ_MESSAGES_STORAGE_KEY, readSet)
    }, [messageId])

    if (loading) {
        return (
            <AppShell hideNav>
                <div className="flex min-h-screen items-center justify-center text-muted-foreground">审核页加载中...</div>
            </AppShell>
        )
    }

    if (!activity || !currentTask) {
        return (
            <AppShell hideNav>
                <div className="flex min-h-screen items-center justify-center text-muted-foreground">审核活动不存在</div>
            </AppShell>
        )
    }

    const handleApprove = async () => {
        await apiClient.approveReviewTask(currentTask.id)
        setAuditStatus("approved")
    }

    const handleReject = async () => {
        await apiClient.rejectReviewTask(currentTask.id, "活动信息存在违规或不完整内容")
        setAuditStatus("rejected")
    }

    return (
        <AppShell hideNav>
            <div className="px-4 py-4 pb-8">
                <header className="mb-4 flex items-center gap-2">
                    <SmartBackButton fallbackHref="/messages" ariaLabel="返回消息列表" />
                    <h1 className="title-sub text-foreground">活动审核</h1>
                </header>

                <div className="ios-glass ios-surface ios-elev-1 rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                        <ClipboardCheck className="h-4 w-4" />
                        <span>学生组织投稿待审核</span>
                    </div>

                    <div className="rounded-xl bg-black/[0.03] p-3">
                        <h2 className="text-lg font-semibold text-foreground">{activity.title}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">投稿组织：{activity.organization.name}</p>
                        <p className="text-sm text-muted-foreground">
                            提交审核到：{currentTask.submittedToOrganizationName || "管理学院新闻宣传中心"}
                        </p>
                        <p className="text-sm text-muted-foreground">提交时间：{currentTask.createdAt || "刚刚"}</p>
                    </div>

                    <div className="mt-3 rounded-xl border border-border/60 bg-white/70 p-3">
                        <p className="mb-2 text-sm font-semibold text-foreground">发起人个人信息</p>
                        <div className="flex items-center gap-3">
                            <img
                                src={currentTask.submitter?.avatar || activity.organizer.avatar}
                                alt={currentTask.submitter?.name || activity.organizer.name}
                                className="h-12 w-12 rounded-full object-cover"
                            />
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-foreground">{currentTask.submitter?.name || activity.organizer.name}</p>
                                <p className="text-xs text-muted-foreground">活动发起人</p>
                            </div>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">学院：待补充</p>
                        <p className="text-xs text-muted-foreground">学号：待补充</p>
                        <p className="text-xs text-muted-foreground">电话：待补充</p>
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">暂无自我介绍</p>
                    </div>

                    <img
                        src={activity.cover}
                        alt={activity.title}
                        className="mt-4 h-44 w-full rounded-xl object-cover"
                    />

                    <div className="mt-4 rounded-xl border border-border/60 bg-white/70 p-3">
                        <p className="mb-2 text-sm font-semibold text-foreground">活动基础信息</p>
                        <div className="space-y-1 text-sm text-muted-foreground">
                            <p>活动分类：{activity.category}</p>
                            <p>活动地点：{activity.location || "线上活动"}</p>
                            <p>活动时间：{activity.date} {activity.time}</p>
                            <p>预计时长：{activity.estimatedDuration || "2小时"}</p>
                            <p>人数上限：{activity.maxParticipants} 人</p>
                            <p>活动标签：{activity.tags.length > 0 ? activity.tags.join(" / ") : "无"}</p>
                        </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-border/60 bg-white/70 p-3">
                        <p className="mb-2 text-sm font-semibold text-foreground">活动介绍</p>
                        <p className="text-sm leading-relaxed text-foreground">{activity.description}</p>
                    </div>

                    {activity.timeline && activity.timeline.length > 0 && (
                        <div className="mt-4 rounded-xl border border-border/60 bg-white/70 p-3">
                            <p className="mb-2 text-sm font-semibold text-foreground">活动流程</p>
                            <div className="space-y-2 text-sm text-muted-foreground">
                                {activity.timeline.map((item) => (
                                    <div key={`${item.time}-${item.content}`} className="rounded-lg bg-black/[0.03] px-3 py-2">
                                        <p className="font-medium text-foreground">{item.time}</p>
                                        <p className="text-xs">{item.content}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activity.rules && activity.rules.length > 0 && (
                        <div className="mt-4 rounded-xl border border-border/60 bg-white/70 p-3">
                            <p className="mb-2 text-sm font-semibold text-foreground">活动规则</p>
                            <ul className="space-y-1 text-sm text-muted-foreground">
                                {activity.rules.map((rule) => (
                                    <li key={rule}>- {rule}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="mt-4 rounded-xl border border-border/60 bg-white/70 p-3">
                        <p className="mb-2 text-sm font-semibold text-foreground">联合组织者</p>
                        <p className="text-sm text-muted-foreground">无联合组织者</p>
                    </div>

                    <div className="mt-4 rounded-xl border border-border/60 bg-white/70 p-3">
                        <p className="mb-2 text-sm font-semibold text-foreground">活动策划案</p>
                        <p className="text-sm text-muted-foreground">未上传</p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={handleReject}
                            className="flex items-center justify-center gap-1 rounded-lg bg-[#FF3B30]/10 py-2.5 text-sm font-medium text-[#FF3B30]"
                        >
                            <XCircle className="h-4 w-4" />
                            驳回
                        </button>
                        <button
                            type="button"
                            onClick={handleApprove}
                            className="flex items-center justify-center gap-1 rounded-lg bg-[#34C759]/10 py-2.5 text-sm font-medium text-[#34C759]"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            审核通过
                        </button>
                    </div>

                    {auditStatus === "approved" && (
                        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                            已审核通过。现在这条活动会在首页显示，适合演示“审核流转后发布”的效果。
                        </div>
                    )}

                    {auditStatus === "rejected" && (
                        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                            已驳回。你可以再次点击“审核通过”恢复到可展示状态。
                        </div>
                    )}

                    {auditStatus === "pending" && (
                        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                            当前状态：待审核。
                        </div>
                    )}

                    <div className="mt-4 flex items-center gap-3">
                        <Link href="/messages" className="text-sm font-medium text-primary">
                            返回消息中心
                        </Link>
                        <Link href="/" className="text-sm font-medium text-primary">
                            去首页查看
                        </Link>
                    </div>
                </div>

                <div className="mt-4 rounded-xl bg-black/[0.03] p-3 text-xs text-muted-foreground">
                    当前“待审核消息”来源：审核任务中心
                </div>
            </div>
        </AppShell>
    )
}

export default function AuditPage() {
    return (
        <Suspense
            fallback={
                <AppShell hideNav>
                    <div className="flex min-h-screen items-center justify-center text-muted-foreground">审核页加载中...</div>
                </AppShell>
            }
        >
            <AuditPageContent />
        </Suspense>
    )
}
