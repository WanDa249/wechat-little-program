"use client"

import { useEffect, useState } from "react"
import { Award, Sparkles } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/components/auth/auth-provider"
import { SmartBackButton } from "@/components/smart-back-button"
import { cn } from "@/lib/utils"

export default function ProfileBadgesPage() {
    const { profile } = useAuth()
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        const container = document.getElementById("main-scroll-container")
        if (!container) return
        const onScroll = () => setScrolled(container.scrollTop > 10)
        container.addEventListener("scroll", onScroll, { passive: true })
        return () => container.removeEventListener("scroll", onScroll)
    }, [])

    const dynamicBadges = profile?.role === "official"
        ? ["官方账号", "内容运营", "优质发布者"]
        : ["活跃参与者", "守时签到", "校园同行"]
    const featuredBadge = dynamicBadges[0]
    const otherBadges = dynamicBadges.slice(1)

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
                    <h1 className="title-sub text-foreground">我的勋章</h1>
                </div>
            </div>

            <div className="space-y-3 px-4 py-3">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] border border-white/70 bg-white/65 px-4 py-3 ring-1 ring-black/[0.03]">
                    <p className="ios-caption text-muted-foreground">勋章进度</p>
                    <p className="mt-1 text-[1.4rem] font-bold text-foreground">已点亮 {dynamicBadges.length} 枚</p>
                    <div className="mt-2 h-2 rounded-full bg-white/65">
                        <div className="h-2 w-[62%] rounded-full bg-[linear-gradient(120deg,#0A84FF_0%,#6A8EFF_100%)]" />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">总体完成度 62%</p>
                </div>

                {featuredBadge && (
                    <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:120ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-4 ring-1 ring-black/[0.03]">
                        <p className="ios-caption text-muted-foreground">本周代表勋章</p>
                        <div className="mt-2 flex items-center gap-3">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[linear-gradient(140deg,#0A84FF_0%,#6A8EFF_100%)] text-white shadow-[0_10px_22px_-12px_rgba(46,106,255,0.56)]">
                                <Sparkles className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-foreground">{featuredBadge}</p>
                                <p className="mt-1 text-xs text-muted-foreground">稀有度：史诗</p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                    {otherBadges.map((badge, index) => (
                        <div key={badge} className={cn("ios-glass ios-surface ios-elev-1 ios-press stagger-item rounded-[1.25rem] border border-white/70 bg-white/65 p-4 text-center ring-1 ring-black/[0.03]", `[animation-delay:${160 + Math.min(index * 30, 260)}ms]`)}>
                            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[linear-gradient(140deg,#0A84FF_0%,#6A8EFF_100%)] text-white shadow-[0_10px_22px_-12px_rgba(46,106,255,0.56)]">
                                <Award className="h-6 w-6 text-white" />
                            </div>
                            <p className="text-sm font-semibold text-foreground leading-6">{badge}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{index % 2 === 0 ? "稀有" : "普通"}</p>
                        </div>
                    ))}
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:260ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <p className="text-sm font-semibold text-foreground">待解锁勋章</p>
                    <div className="mt-2 space-y-2">
                        <div className="flex items-center justify-between rounded-xl bg-white/62 px-3 py-2 text-xs">
                            <span className="text-muted-foreground">连续 7 天签到</span>
                            <span className="font-medium text-primary">进度 5/7</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-white/62 px-3 py-2 text-xs">
                            <span className="text-muted-foreground">发布 10 条活动</span>
                            <span className="font-medium text-primary">进度 8/10</span>
                        </div>
                    </div>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:300ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <p className="text-sm font-semibold text-foreground">获取路径</p>
                    <div className="mt-2 space-y-2 text-xs text-muted-foreground">
                        <div className="rounded-xl bg-white/62 px-3 py-2">参与活动并按时签到，可累计活跃类勋章进度。</div>
                        <div className="rounded-xl bg-white/62 px-3 py-2">发布优质内容并获得互动，可累计创作类勋章进度。</div>
                    </div>
                </div>
            </div>
        </AppShell>
    )
}


