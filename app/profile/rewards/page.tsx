"use client"

import { useEffect, useState } from "react"
import { Gift } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/components/auth/auth-provider"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import { cn } from "@/lib/utils"

const rewards = [
    { id: "r1", name: "好运签", desc: "提升下一次活动抽签概率", points: 120 },
    { id: "r2", name: "必中签", desc: "下次报名抽签自动保底通过", points: 260 },
    { id: "r3", name: "优先报名权", desc: "指定活动可提前进入报名队列", points: 340 },
    { id: "r4", name: "荣誉称号", desc: "个人主页展示专属头衔", points: 180 },
    { id: "r5", name: "限定头像框", desc: "获得一款高辨识度平台头像框", points: 220 },
]

export default function ProfileRewardsPage() {
    const { refreshProfile } = useAuth()
    const [scrolled, setScrolled] = useState(false)
    const [submittingRewardId, setSubmittingRewardId] = useState<string | null>(null)
    const [hint, setHint] = useState("")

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
                    <h1 className="title-sub text-foreground">权益兑换</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-3.5 px-4 py-4">
                {rewards.map((reward, index) => (
                    <div
                        key={reward.id}
                        className={cn(
                            "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex items-center gap-3.5 rounded-[1.25rem] bg-white/65 p-3.5 ring-1 ring-black/[0.03]",
                            `[animation-delay:${80 + Math.min(index * 40, 280)}ms]`
                        )}
                    >
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0A84FF]/10">
                            <Gift className="h-6 w-6 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-semibold text-foreground">{reward.name}</p>
                            <p className="text-[12px] text-muted-foreground">{reward.desc}</p>
                        </div>
                        <button
                            onClick={async () => {
                                if (submittingRewardId) return
                                setSubmittingRewardId(reward.id)
                                try {
                                    await apiClient.redeemReward({
                                        rewardId: reward.id,
                                        rewardName: reward.name,
                                        cost: reward.points,
                                    })
                                    await refreshProfile()
                                    setHint(`已兑换：${reward.name}`)
                                } catch (error) {
                                    const message = error instanceof Error ? error.message : "兑换失败"
                                    setHint(message)
                                } finally {
                                    setSubmittingRewardId(null)
                                }
                            }}
                            disabled={submittingRewardId === reward.id}
                            className="ios-press rounded-lg bg-[#0A84FF] px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-70"
                        >
                            {reward.points} 积分兑换
                        </button>
                    </div>
                ))}

                {hint && (
                    <div className="ios-glass ios-surface ios-elev-1 rounded-[1.25rem] bg-white/65 p-3 text-[12px] text-muted-foreground ring-1 ring-black/[0.03]">
                        {hint}
                    </div>
                )}

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:320ms] rounded-[1.25rem] bg-white/65 p-4 text-[12px] text-muted-foreground ring-1 ring-black/[0.03]">
                    这里仅展示平台内权益，不包含任何实物礼品或现金等实际价值内容。
                </div>
            </div>
        </AppShell>
    )
}


