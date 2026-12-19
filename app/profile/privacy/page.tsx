"use client"

import { useEffect, useState } from "react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { cn } from "@/lib/utils"

const privacyItems = [
    { label: "允许被搜索到", desc: "开启后，其他用户可通过昵称搜索到你", enabled: true },
    { label: "报名公开展示", desc: "展示你的报名记录给关注者", enabled: false },
    { label: "活动足迹可见", desc: "在地图页显示最近到访痕迹", enabled: true },
    { label: "通讯录匹配", desc: "使用通讯录辅助推荐熟人账号", enabled: false },
]

export default function ProfilePrivacyPage() {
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
                    <SmartBackButton fallbackHref="/profile/settings" ariaLabel="返回设置" />
                    <h1 className="title-sub text-foreground">隐私权限</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-4 px-4 py-4">
                <section className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <div className="space-y-3">
                        {privacyItems.map((item, index) => (
                            <div key={item.label} className={cn("ios-press flex items-center justify-between gap-3 rounded-xl bg-black/[0.03] px-3 py-3", `[animation-delay:${120 + Math.min(index * 30, 210)}ms]`)}>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[14px] font-medium text-foreground">{item.label}</p>
                                    <p className="mt-1 text-[12px] text-muted-foreground">{item.desc}</p>
                                </div>
                                <button
                                    className={cn(
                                        "rounded-full px-3 py-1 text-[12px] font-medium",
                                        item.enabled ? "bg-[#0A84FF]/10 text-[#0A84FF]" : "bg-black/[0.06] text-muted-foreground"
                                    )}
                                >
                                    {item.enabled ? "已开启" : "已关闭"}
                                </button>
                            </div>
                        ))}
                    </div>
                </section>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:260ms] rounded-[1.25rem] bg-white/65 p-4 text-[12px] text-muted-foreground ring-1 ring-black/[0.03]">
                    隐私设置仅影响展示和推荐方式，不会改变已提交内容的历史记录。
                </div>
            </div>
        </AppShell>
    )
}

