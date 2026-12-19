"use client"

import { useEffect, useState } from "react"
import { UserPlus } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { cn } from "@/lib/utils"

const followers = [
    { id: "f-1", name: "晨跑小队", intro: "每周校园晨跑打卡", avatar: "/placeholder-user.jpg" },
    { id: "f-2", name: "摄影爱好者小林", intro: "记录活动中的光影时刻", avatar: "/placeholder-user.jpg" },
    { id: "f-3", name: "社团秘书处", intro: "关注校园官方活动动态", avatar: "/placeholder-user.jpg" },
]

export default function ProfileFollowersPage() {
    const [scrolled, setScrolled] = useState(false)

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
                    <h1 className="title-sub text-foreground">我的粉丝</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-3.5 px-4 py-4">
                {followers.map((user, index) => (
                    <div
                        key={user.id}
                        className={cn(
                            "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex items-center gap-3.5 rounded-[1.25rem] bg-white/65 p-3.5 ring-1 ring-black/[0.03]",
                            `[animation-delay:${80 + Math.min(index * 40, 240)}ms]`
                        )}
                    >
                        <img src={user.avatar} alt={user.name} className="h-12 w-12 rounded-full object-cover" />
                        <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-semibold text-foreground">{user.name}</p>
                            <p className="line-clamp-1 text-[12px] text-muted-foreground">{user.intro}</p>
                        </div>
                        <span className="rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] text-muted-foreground">粉丝</span>
                    </div>
                ))}

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:280ms] rounded-[1.25rem] bg-white/65 p-4 text-[12px] text-muted-foreground ring-1 ring-black/[0.03]">
                    <p className="flex items-center gap-2"><UserPlus className="h-4 w-4" />提升活跃度和发布质量，有助于获得更多粉丝关注。</p>
                </div>
            </div>
        </AppShell>
    )
}


