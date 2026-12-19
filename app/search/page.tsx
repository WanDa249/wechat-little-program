"use client"

import { useDeferredValue, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Search, MapPin, Users, Calendar, X } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import type { Activity } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

export default function SearchPage() {
    const [activities, setActivities] = useState<Activity[]>([])
    const [query, setQuery] = useState("")
    const [scrolled, setScrolled] = useState(false)
    const keyword = query.trim().toLowerCase()
    const deferredKeyword = useDeferredValue(keyword)

    useEffect(() => {
        let mounted = true
        apiClient.getActivities()
            .then((result) => {
                if (!mounted) return
                setActivities(result.list || [])
            })
            .catch(() => {
                if (!mounted) return
                setActivities([])
            })

        return () => {
            mounted = false
        }
    }, [])

    useEffect(() => {
        const handleScroll = () => {
            const scrollContainer = document.getElementById('main-scroll-container')
            if (scrollContainer) {
                setScrolled(scrollContainer.scrollTop > 10)
            }
        }

        const scrollContainer = document.getElementById('main-scroll-container')
        if (scrollContainer) {
            scrollContainer.addEventListener("scroll", handleScroll, { passive: true })
            return () => scrollContainer.removeEventListener("scroll", handleScroll)
        }
    }, [])

    const recommendedActivities = useMemo(() => {
        return [...activities]
            .sort((a, b) => {
                const scoreA = (a.isHot ? 2 : 0) + (a.isNew ? 1 : 0) + a.participants / Math.max(a.maxParticipants, 1)
                const scoreB = (b.isHot ? 2 : 0) + (b.isNew ? 1 : 0) + b.participants / Math.max(b.maxParticipants, 1)
                return scoreB - scoreA
            })
            .slice(0, 6)
    }, [activities])

    const results = useMemo(() => {
        if (!deferredKeyword) return recommendedActivities

        return activities.filter((activity) => {
            return (
                activity.title.toLowerCase().includes(deferredKeyword) ||
                activity.category.toLowerCase().includes(deferredKeyword) ||
                activity.location.toLowerCase().includes(deferredKeyword) ||
                activity.organizer.name.toLowerCase().includes(deferredKeyword)
            )
        })
    }, [activities, deferredKeyword, recommendedActivities])

    return (
        <AppShell>
            <div className="page-wall-search flex h-full flex-col pb-24">
                <div className={cn(
                    "sticky top-0 z-50 px-5 pt-2 pb-4 transition-[background-color,box-shadow,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    scrolled || query ? "ios-glass bg-white/72 shadow-sm" : "bg-transparent"
                )}>
                    <div className="flex items-center gap-3">
                        <SmartBackButton fallbackHref="/" ariaLabel="返回" className="ios-press flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-white/70 shadow-sm ring-1 ring-black/[0.04] backdrop-blur-sm" />
                        <div className="ios-glass ios-surface ios-elev-1 ios-press flex h-[42px] min-w-0 flex-1 items-center gap-2 rounded-full bg-white/75 px-4 ring-1 ring-black/[0.04]">
                            <Search className="h-[18px] w-[18px] text-[#0A84FF]" />
                            <input
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="搜索活动、地点..."
                                className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-muted-foreground/60 text-foreground"
                            />
                            {query && (
                                <button
                                    onClick={() => setQuery("")}
                                    className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-black/10 text-white hover:bg-black/20"
                                    aria-label="清空关键词"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <div id="main-scroll-container" className="hide-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-2">
                    <div className="stagger-item [animation-delay:80ms] mb-5 flex items-center justify-between">
                        <h2 className="text-[17px] font-bold text-foreground">
                            {!deferredKeyword ? "发现精彩" : "搜索结果"}
                        </h2>
                        <span className="font-num text-[13px] font-medium text-muted-foreground/60">
                            共 {results.length} 条
                        </span>
                    </div>

                    {results.length === 0 ? (
                        <div className="stagger-item [animation-delay:120ms] flex flex-col items-center justify-center py-20">
                            <div className="mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-black/[0.03]">
                                <Search className="h-[32px] w-[32px] text-black/15" />
                            </div>
                            <p className="text-[15px] font-semibold text-muted-foreground/70">没有找到匹配内容</p>
                            <p className="mt-1 text-[13px] font-medium text-muted-foreground/40">换个关键词试试</p>
                        </div>
                    ) : (
                        <div className="space-y-3.5 pb-8">
                            {results.map((activity) => (
                                <Link
                                    key={activity.id}
                                    href={`/activities/${activity.id}`}
                                    className={cn(
                                        "card-visibility-lazy ios-glass ios-surface ios-elev-1 ios-press flex h-[116px] gap-3.5 overflow-hidden rounded-[1.25rem] bg-white/60 p-3 ring-1 ring-black/[0.03] transition-[transform,opacity,box-shadow] duration-200 active:scale-[0.99]"
                                    )}
                                >
                                    <img
                                        src={activity.cover}
                                        alt={activity.title}
                                        loading="lazy"
                                        className="h-full w-[92px] shrink-0 rounded-[0.85rem] object-cover ring-1 ring-black/[0.04]"
                                    />
                                    <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                                        <h3 className="line-clamp-2 text-[15px] font-bold leading-[1.3] text-foreground">{activity.title}</h3>
                                        <div className="space-y-1.5">
                                            <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground/80">
                                                <Calendar className="h-[14px] w-[14px] shrink-0 text-[#0A84FF]/70" />
                                                <span className="font-num truncate">{activity.date} {activity.time}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground/80">
                                                    <Users className="h-[14px] w-[14px] shrink-0 text-[#34C759]/70" />
                                                    <span className="font-num">{activity.participants}/{activity.maxParticipants} 人</span>
                                                </div>
                                                {activity.location.trim() && (
                                                    <div className="flex items-center gap-1 text-[12px] font-medium text-muted-foreground/80">
                                                        <MapPin className="h-[12px] w-[12px] text-muted-foreground/60" />
                                                        <span className="truncate max-w-[80px]">{activity.location}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppShell>
    )
}
