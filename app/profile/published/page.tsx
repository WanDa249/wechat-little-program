"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Eye, MessageCircle, PenSquare, Sparkles } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { cn } from "@/lib/utils"
import { apiClient } from "@/lib/api-client"

export default function ProfilePublishedPage() {
    const [publishedActivities, setPublishedActivities] = useState<Array<{
        id: string
        title: string
        cover: string
        date: string
        time: string
        status: "pending" | "published" | "draft"
        views: number
        comments: number
    }>>([])
    const [scrolled, setScrolled] = useState(false)
    const [activeFilter, setActiveFilter] = useState<"all" | "pending" | "published" | "draft">("all")

    useEffect(() => {
        let mounted = true
        Promise.all([apiClient.getPublishHistory(), apiClient.getPublishDrafts()])
            .then(async ([records, drafts]) => {
                const publishEntries = await Promise.all(records.map(async (record) => {
                    try {
                        const activity = await apiClient.getActivity(record.activityId)
                        return {
                            id: activity.id,
                            title: activity.title,
                            cover: activity.cover,
                            date: activity.date,
                            time: activity.time,
                            status: record.status === "approved"
                                ? "published"
                                : record.status === "pending"
                                    ? "pending"
                                    : "draft",
                            views: 0,
                            comments: 0,
                        }
                    } catch {
                        return null
                    }
                }))

                const draftEntries = drafts.map((draft) => ({
                    id: draft.id,
                    title: draft.title,
                    cover: "/pic/extracted/posters/A001.png",
                    date: "",
                    time: "",
                    status: "draft" as const,
                    views: 0,
                    comments: 0,
                }))

                if (!mounted) return
                setPublishedActivities([
                    ...publishEntries.filter((item): item is NonNullable<typeof item> => Boolean(item)),
                    ...draftEntries,
                ])
            })
            .catch(() => {
                if (!mounted) return
                setPublishedActivities([])
            })

        return () => {
            mounted = false
        }
    }, [])

    useEffect(() => {
        const container = document.getElementById("main-scroll-container")
        if (!container) return
        const onScroll = () => setScrolled(container.scrollTop > 10)
        container.addEventListener("scroll", onScroll, { passive: true })
        return () => container.removeEventListener("scroll", onScroll)
    }, [])

    const filteredActivities = useMemo(() => {
        if (activeFilter === "all") return publishedActivities
        return publishedActivities.filter((activity) => activity.status === activeFilter)
    }, [activeFilter])

    const statusText: Record<string, string> = {
        pending: "审核中",
        published: "已发布",
        draft: "草稿",
    }

    const statusClass: Record<string, string> = {
        pending: "text-[#4A78F4] bg-[#4A78F4]/10",
        published: "text-[#0A84FF] bg-[#0A84FF]/10",
        draft: "text-foreground/70 bg-foreground/10",
    }

    const totalViews = publishedActivities.reduce((sum, item) => sum + item.views, 0)
    const totalComments = publishedActivities.reduce((sum, item) => sum + item.comments, 0)

    return (
        <AppShell>
            <div
                className={cn(
                    "ios-glass sticky top-0 z-40 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    scrolled ? "border-b border-white/70 bg-white/75" : "bg-transparent"
                )}
            >
                <div className="stagger-item [animation-delay:40ms] flex min-h-[46px] items-center gap-2">
                    <SmartBackButton fallbackHref="/profile" ariaLabel="返回我的页面" />
                    <h1 className="title-sub text-foreground">我的发布</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-3 px-4 py-3">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] border border-white/70 bg-white/65 px-4 py-3 ring-1 ring-black/[0.03]">
                    <p className="ios-caption text-muted-foreground">发布统计</p>
                    <p className="mt-1 text-[1.4rem] font-bold text-foreground">{publishedActivities.length} 条内容</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-white/62 px-2 py-2 text-center text-muted-foreground">总浏览 {totalViews}</div>
                        <div className="rounded-xl bg-white/62 px-2 py-2 text-center text-muted-foreground">总评论 {totalComments}</div>
                    </div>
                </div>

                <div className="stagger-item [animation-delay:120ms] flex flex-wrap gap-2">
                    {[
                        { key: "all", label: "全部" },
                        { key: "pending", label: "审核中" },
                        { key: "published", label: "已发布" },
                        { key: "draft", label: "草稿" },
                    ].map((item) => (
                        <button
                            key={item.key}
                            onClick={() => setActiveFilter(item.key as "all" | "pending" | "published" | "draft")}
                            className={cn(
                                "ios-press rounded-full px-3 py-1.5 text-xs font-medium",
                                activeFilter === item.key
                                    ? "ios-vivid-pill text-white"
                                    : "ios-chip border border-white/70 bg-white/70 text-muted-foreground"
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {filteredActivities.map((activity, index) => (
                    <Link
                        key={activity.id}
                        href={`/activities/${activity.id}`}
                        className={cn(
                            "ios-glass ios-surface ios-elev-1 ios-press stagger-item overflow-hidden rounded-[1.25rem] border border-white/70 bg-white/65 ring-1 ring-black/[0.03]",
                            `[animation-delay:${150 + Math.min(index * 40, 300)}ms]`
                        )}
                    >
                        <img src={activity.cover} alt={activity.title} className="h-36 w-full object-cover" />
                        <div className="p-3.5">
                            <div className="mb-2 flex items-center justify-between">
                                <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", statusClass[activity.status])}>
                                    {statusText[activity.status]}
                                </span>
                                <span className="text-xs text-muted-foreground">{activity.date} {activity.time}</span>
                            </div>
                            <h2 className="line-clamp-2 text-[15px] font-semibold text-foreground">{activity.title}</h2>
                            <div className="mt-2.5 flex items-center gap-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{activity.views}</span>
                                <span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{activity.comments}</span>
                            </div>
                            <div className="mt-2.5 flex justify-end">
                                <span className="inline-flex items-center gap-1 rounded-xl bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                                    <PenSquare className="h-3.5 w-3.5" />
                                    查看详情
                                </span>
                            </div>
                        </div>
                    </Link>
                ))}

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:320ms] rounded-[1.25rem] border border-white/70 bg-white/65 px-4 py-3 ring-1 ring-black/[0.03]">
                    <p className="text-sm font-semibold text-foreground">发布建议</p>
                    <div className="mt-2 flex items-start gap-2 rounded-xl bg-white/62 px-3 py-2">
                        <Sparkles className="mt-0.5 h-4 w-4 text-primary" />
                        <p className="text-xs leading-5 text-muted-foreground">标题前 12 字放核心信息，封面主体占比建议超过 60%，转化率更高。</p>
                    </div>
                </div>
            </div>
        </AppShell>
    )
}


