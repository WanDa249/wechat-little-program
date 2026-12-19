"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Star, TrendingUp } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { useAuth } from "@/components/auth/auth-provider"
import { getGrowthRules } from "@/lib/user-governance"
import { cn } from "@/lib/utils"

const growthRules = getGrowthRules()

const levelThresholds = [
    { level: 1, min: 0 },
    { level: 2, min: 300 },
    { level: 3, min: 900 },
    { level: 4, min: 2000 },
    { level: 5, min: 3600 },
]

export default function ProfilePointsPage() {
    const { profile } = useAuth()
    const [scrolled, setScrolled] = useState(false)

    const points = profile?.points ?? 0
    const level = profile?.level ?? 1
    const nextLevelInfo = levelThresholds.find((item) => item.level === level + 1)
    const pointsToNext = nextLevelInfo ? Math.max(nextLevelInfo.min - points, 0) : 0
    const currentLevelMin = levelThresholds.find((item) => item.level === level)?.min || 0
    const currentLevelCap = nextLevelInfo?.min || currentLevelMin + 1000
    const progress = Math.min(100, Math.max(0, ((points - currentLevelMin) / (currentLevelCap - currentLevelMin)) * 100))
    const progressWidthClass =
        progress >= 95 ? "w-full" :
            progress >= 85 ? "w-[85%]" :
                progress >= 70 ? "w-[70%]" :
                    progress >= 55 ? "w-[55%]" :
                        progress >= 40 ? "w-[40%]" :
                            progress >= 25 ? "w-[25%]" :
                                progress >= 10 ? "w-[10%]" : "w-[5%]"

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
                    <h1 className="title-sub text-foreground">积分与等级</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-4 px-4 py-4">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.3rem] p-5 ring-1 ring-black/[0.03]">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">当前等级</p>
                            <p className="mt-1 flex items-end gap-1 text-2xl font-bold text-foreground">Lv.{level}</p>
                        </div>
                        <div className="rounded-full bg-blue-50 px-2.5 py-1">
                            <p className="text-[10px] font-semibold text-blue-600">去升级</p>
                        </div>
                    </div>

                    <div className="mt-6">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">累计积分</p>
                        <p className="mt-0.5 text-[2.15rem] font-bold tracking-tight text-foreground">{points}</p>
                    </div>

                    <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-black/[0.04]">
                        <div className={cn("h-full rounded-full bg-[linear-gradient(90deg,#0A84FF,#69D7C8)]", progressWidthClass)} />
                    </div>
                    <p className="mt-2.5 text-xs text-muted-foreground">
                        {nextLevelInfo
                            ? <>距离 <span className="font-semibold text-foreground/80">Lv.{level + 1}</span> 还需 {pointsToNext} 积分</>
                            : <>已达到当前积分体系最高等级，继续活跃可获得运营荣誉勋章</>}
                    </p>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:120ms] rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <h2 className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-foreground">
                        <TrendingUp className="h-4 w-4 text-primary" />
                        获取积分规则
                    </h2>
                    <div className="space-y-2">
                        {growthRules.map((rule, index) => (
                            <div key={rule.action} className={cn("ios-press flex items-center justify-between rounded-xl bg-black/[0.03] px-3 py-2.5", `[animation-delay:${150 + Math.min(index * 30, 240)}ms]`)}>
                                <span className="text-[14px] text-foreground">{rule.action}</span>
                                <div className="text-right">
                                    <p className="text-[14px] font-semibold text-primary">{rule.points}</p>
                                    <p className="text-[11px] text-muted-foreground">{rule.note}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:280ms] rounded-[1.25rem] bg-white/65 p-4 text-[12px] text-muted-foreground ring-1 ring-black/[0.03]">
                    <p className="flex items-center gap-2"><Star className="h-4 w-4 text-primary" />积分用于等级、曝光权重和部分权益兑换，平台会对异常刷分做回滚与惩罚，保证体系权威性。</p>
                </div>
            </div>
        </AppShell>
    )
}


