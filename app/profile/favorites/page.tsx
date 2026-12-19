"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Calendar, Heart, MapPin } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import type { Activity } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

export default function ProfileFavoritesPage() {
    const [favoriteActivities, setFavoriteActivities] = useState<Activity[]>([])
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        let mounted = true
        apiClient.getMyFavorites()
            .then((list) => {
                if (!mounted) return
                setFavoriteActivities(list)
            })
            .catch(() => {
                if (!mounted) return
                setFavoriteActivities([])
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
                    <h1 className="title-sub text-foreground">我的收藏</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-3.5 px-4 py-4">
                {favoriteActivities.map((activity, index) => (
                    <Link
                        key={activity.id}
                        href={`/activities/${activity.id}`}
                        className={cn(
                            "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex gap-3.5 rounded-[1.25rem] bg-white/65 p-3.5 ring-1 ring-black/[0.03]",
                            `[animation-delay:${80 + Math.min(index * 40, 240)}ms]`
                        )}
                    >
                        <img src={activity.cover} alt={activity.title} className="h-[88px] w-[88px] rounded-[0.95rem] object-cover" />
                        <div className="min-w-0 flex-1">
                            <h2 className="line-clamp-2 text-[15px] font-semibold leading-[1.35] text-foreground">{activity.title}</h2>
                            {activity.location.trim() && (
                                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                                    <MapPin className="h-3.5 w-3.5 text-[#0A84FF]/70" />
                                    <span className="line-clamp-1">{activity.location}</span>
                                </p>
                            )}
                            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5 text-[#34C759]/70" />
                                <span>{activity.date} {activity.time}</span>
                            </p>
                        </div>
                        <Heart className="mt-0.5 h-5 w-5 shrink-0 fill-[#FF375F]/85 text-[#FF375F]" />
                    </Link>
                ))}
            </div>
        </AppShell>
    )
}


