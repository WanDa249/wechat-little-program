"use client"

import Link from "next/link"
import { CalendarClock, CircleCheck, CircleDashed, CircleX, FileText } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

const statusTabs = [
    { id: "all", label: "全部" },
    { id: "draft", label: "草稿" },
    { id: "pending", label: "审核中" },
    { id: "approved", label: "已通过" },
    { id: "rejected", label: "已驳回" },
]

const iconMap = {
    draft: CircleDashed,
    pending: CalendarClock,
    approved: CircleCheck,
    rejected: CircleX,
}

const colorMap = {
    draft: "text-muted-foreground",
    pending: "text-amber-600",
    approved: "text-primary",
    rejected: "text-destructive",
}

export default function PublishHistoryPage({
    searchParams,
}: {
    searchParams?: { status?: string | string[] }
}) {
    const [recordsSource, setRecordsSource] = useState<Array<{
        id: string
        status: "draft" | "pending" | "approved" | "rejected"
        submitTime: string
        feedback?: string
        activity?: { id: string; title: string }
        title?: string
    }>>([])
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        let mounted = true
        Promise.all([apiClient.getPublishHistory(), apiClient.getPublishDrafts()])
            .then(async ([records, drafts]) => {
                const publishEntries = await Promise.all(records.map(async (record) => {
                    try {
                        const activity = await apiClient.getActivity(record.activityId)
                        return {
                            id: record.id,
                            status: record.status,
                            submitTime: record.submitTime,
                            feedback: record.feedback,
                            activity: {
                                id: activity.id,
                                title: activity.title,
                            },
                        }
                    } catch {
                        return null
                    }
                }))

                const draftEntries = drafts.map((draft) => ({
                    id: draft.id,
                    status: "draft" as const,
                    submitTime: draft.updatedAt,
                    title: draft.title,
                }))

                if (!mounted) return
                setRecordsSource([
                    ...publishEntries.filter((item): item is NonNullable<typeof item> => Boolean(item)),
                    ...draftEntries,
                ])
            })
            .catch(() => {
                if (!mounted) return
                setRecordsSource([])
            })

        return () => {
            mounted = false
        }
    }, [])

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10)
        window.addEventListener("scroll", onScroll, { passive: true })
        return () => window.removeEventListener("scroll", onScroll)
    }, [])

    const currentStatus = Array.isArray(searchParams?.status)
        ? searchParams?.status[0] || "all"
        : searchParams?.status || "all"

    const records = recordsSource.filter((item) => {
        if (currentStatus === "all") return true
        return item.status === currentStatus
    })

    return (
        <AppShell>
            <div className={cn("ios-glass sticky top-0 z-30 backdrop-blur-md transition-all", scrolled ? "border-b border-white/70 bg-white/75" : "bg-transparent")}>
                <div className="flex items-center gap-2 px-4 py-3">
                    <SmartBackButton fallbackHref="/publish" ariaLabel="返回发布页" />
                    <h1 className="title-sub text-foreground">发布记录</h1>
                </div>

                <div className="flex gap-2 overflow-x-auto px-4 pb-3">
                    {statusTabs.map((tab) => (
                        <Link
                            key={tab.id}
                            href={tab.id === "all" ? "/publish/history" : `/publish/history?status=${tab.id}`}
                            className={cn(
                                "ios-press rounded-full px-3 py-1.5 text-xs transition-colors",
                                currentStatus === tab.id ? "bg-primary text-primary-foreground" : "bg-white/75 text-muted-foreground"
                            )}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </div>
            </div>

            <div className="content-rhythm space-y-3 px-4 py-4">
                {records.length === 0 ? (
                    <div className="ios-glass ios-surface ios-elev-1 flex flex-col items-center justify-center rounded-xl bg-white/65 py-16 text-center ring-1 ring-black/[0.03]">
                        <FileText className="mb-3 h-10 w-10 text-muted-foreground/60" />
                        <p className="font-medium text-foreground">暂无记录</p>
                        <p className="mt-1 text-sm text-muted-foreground">当前分类下没有发布内容</p>
                    </div>
                ) : (
                    records.map((record, index) => {
                        const Icon = iconMap[record.status]
                        const title = record.activity?.title || record.title || "未命名内容"
                        return (
                            <div key={record.id} className={cn("ios-glass ios-surface ios-elev-1 ios-press stagger-item rounded-2xl bg-white/65 p-4 ring-1 ring-black/[0.03]", `[animation-delay:${80 + Math.min(index * 35, 280)}ms]`)}>
                                <div className="mb-2 flex items-start justify-between gap-2">
                                    <h2 className="line-clamp-2 text-sm font-semibold text-foreground">{title}</h2>
                                    <span className={cn("flex items-center gap-1 text-xs font-medium", colorMap[record.status])}>
                                        <Icon className="h-3.5 w-3.5" />
                                        {statusTabs.find((tab) => tab.id === record.status)?.label}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">提交时间：{record.submitTime}</p>
                                {record.feedback && (
                                    <p className="mt-2 rounded-lg bg-destructive/10 px-2 py-1.5 text-xs text-destructive">
                                        驳回意见：{record.feedback}
                                    </p>
                                )}
                                <div className="mt-3 flex gap-2">
                                    {record.activity ? (
                                        <Link href={`/activities/${record.activity.id}`} className="ios-press rounded-lg bg-black/[0.04] px-3 py-1.5 text-xs text-foreground">
                                            查看详情
                                        </Link>
                                    ) : (
                                        <Link href={record.title?.includes("图文") ? "/publish/post" : "/publish/activity"} className="ios-press rounded-lg bg-primary/10 px-3 py-1.5 text-xs text-primary">
                                            继续编辑
                                        </Link>
                                    )}
                                </div>
                            </div>
                        )
                    })
                )}
            </div>
        </AppShell>
    )
}

