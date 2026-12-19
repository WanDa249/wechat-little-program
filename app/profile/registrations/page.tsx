"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CalendarClock, Sparkles } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import type { Activity, RegistrationRecord } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

export default function ProfileRegistrationsPage() {
    const [records, setRecords] = useState<RegistrationRecord[]>([])
    const [recommendedActivities, setRecommendedActivities] = useState<Activity[]>([])
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        let mounted = true
        Promise.all([apiClient.getMyRegistrations(), apiClient.getActivities()])
            .then(([myRegistrations, allActivities]) => {
                if (!mounted) return
                setRecords(myRegistrations)
                const joinedIds = new Set(myRegistrations.map((item) => item.activityId))
                setRecommendedActivities((allActivities.list || []).filter((item) => !joinedIds.has(item.id)).slice(0, 3))
            })
            .catch(() => {
                if (!mounted) return
                setRecords([])
                setRecommendedActivities([])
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

    const today = new Date().toISOString().slice(0, 10)
    const upcomingRecords = records.filter((record) => record.activity.date >= today)
    const historyRecords = records.filter((record) => record.activity.date < today)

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
                    <h1 className="title-sub text-foreground">我的报名</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-3 px-4 py-3">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] border border-white/70 bg-white/65 px-4 py-3 ring-1 ring-black/[0.03]">
                    <p className="ios-caption text-muted-foreground">报名概览</p>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-white/62 px-2 py-2 text-center">
                            <p className="text-[1.1rem] font-bold text-foreground">{records.length}</p>
                            <p className="text-[11px] text-muted-foreground">总计</p>
                        </div>
                        <div className="rounded-xl bg-white/62 px-2 py-2 text-center">
                            <p className="text-[1.1rem] font-bold text-primary">{upcomingRecords.length}</p>
                            <p className="text-[11px] text-muted-foreground">即将开始</p>
                        </div>
                        <div className="rounded-xl bg-white/62 px-2 py-2 text-center">
                            <p className="text-[1.1rem] font-bold text-foreground/75">{historyRecords.length}</p>
                            <p className="text-[11px] text-muted-foreground">历史记录</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <h2 className="ios-section-label">即将开始</h2>
                    {upcomingRecords.map((record, index) => (
                        <Link
                            key={record.id}
                            href={`/activities/${record.activityId}`}
                            className={cn(
                                "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex gap-3 rounded-[1.25rem] border border-white/70 bg-white/65 p-3 ring-1 ring-black/[0.03]",
                                `[animation-delay:${110 + Math.min(index * 30, 240)}ms]`
                            )}
                        >
                            <img
                                src={record.activity.cover || "/placeholder.jpg"}
                                alt={record.activity.title}
                                className="h-20 w-20 rounded-xl object-cover"
                            />
                            <div className="min-w-0 flex-1">
                                <h2 className="line-clamp-2 text-[15px] font-semibold leading-6 text-foreground">{record.activity.title}</h2>
                                <p className="mt-1 text-xs text-muted-foreground">{record.activity.location}</p>
                                <div className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                                    <CalendarClock className="h-3.5 w-3.5" />
                                    <span>{record.activity.date} {record.activity.time}</span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>

                {historyRecords.length > 0 && (
                    <div className="space-y-2">
                        <h2 className="ios-section-label">历史报名</h2>
                        {historyRecords.slice(0, 3).map((record, index) => (
                            <Link
                                key={`history-${record.id}`}
                                href={`/activities/${record.activityId}`}
                                className={cn(
                                    "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex gap-3 rounded-[1.25rem] border border-white/70 bg-white/65 p-3 opacity-90 ring-1 ring-black/[0.03]",
                                    `[animation-delay:${180 + Math.min(index * 30, 260)}ms]`
                                )}
                            >
                                <img
                                    src={record.activity.cover || "/placeholder.jpg"}
                                    alt={record.activity.title}
                                    className="h-[72px] w-[72px] rounded-xl object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <h2 className="line-clamp-1 text-sm font-medium text-foreground">{record.activity.title}</h2>
                                    <p className="mt-1 text-xs text-muted-foreground">{record.activity.date} {record.activity.time}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                <div className="space-y-2 pb-2">
                    <h2 className="ios-section-label">为你推荐</h2>
                    {recommendedActivities.map((activity, index) => (
                        <Link
                            key={`rec-${activity.id}`}
                            href={`/activities/${activity.id}`}
                            className={cn(
                                "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex items-center gap-3 rounded-[1.25rem] border border-white/70 bg-white/65 p-3 ring-1 ring-black/[0.03]",
                                `[animation-delay:${220 + Math.min(index * 30, 300)}ms]`
                            )}
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(140deg,#0A84FF_0%,#6A8EFF_100%)] text-white">
                                <Sparkles className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="line-clamp-1 text-sm font-semibold text-foreground">{activity.title}</p>
                                <p className="line-clamp-1 text-xs text-muted-foreground">{activity.location}</p>
                            </div>
                        </Link>
                    ))}
                </div>

                {upcomingRecords.length === 0 && (
                    <Link
                        href="/"
                        className="ios-glass ios-surface ios-elev-1 ios-press flex items-center justify-center rounded-[1.25rem] border border-white/70 bg-white/65 px-4 py-8 text-sm font-medium text-primary ring-1 ring-black/[0.03]"
                    >
                        去首页发现更多活动
                    </Link>
                )}
            </div>
        </AppShell>
    )
}


