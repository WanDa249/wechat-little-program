"use client"

import { useEffect, useState } from "react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { cn } from "@/lib/utils"

const languages = [
    { label: "简体中文", active: true },
    { label: "English", active: false },
    { label: "粤语显示", active: false },
]

const regions = [
    { label: "中国大陆", active: true },
    { label: "中国香港", active: false },
    { label: "中国台湾", active: false },
]

export default function ProfileLanguagePage() {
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
                    <h1 className="title-sub text-foreground">语言与地区</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-4 px-4 py-4">
                <section className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <h2 className="mb-3 text-[14px] font-semibold text-foreground">语言</h2>
                    <div className="space-y-2">
                        {languages.map((item, index) => (
                            <button
                                key={item.label}
                                className={cn(
                                    "ios-press flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[14px]",
                                    `[animation-delay:${110 + Math.min(index * 30, 180)}ms]`,
                                    item.active ? "bg-[#0A84FF]/10 text-[#0A84FF]" : "bg-black/[0.03] text-foreground"
                                )}
                            >
                                <span>{item.label}</span>
                                <span>{item.active ? "当前" : "切换"}</span>
                            </button>
                        ))}
                    </div>
                </section>

                <section className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:200ms] rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <h2 className="mb-3 text-[14px] font-semibold text-foreground">地区</h2>
                    <div className="space-y-2">
                        {regions.map((item, index) => (
                            <button
                                key={item.label}
                                className={cn(
                                    "ios-press flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[14px]",
                                    `[animation-delay:${230 + Math.min(index * 30, 300)}ms]`,
                                    item.active ? "bg-[#0A84FF]/10 text-[#0A84FF]" : "bg-black/[0.03] text-foreground"
                                )}
                            >
                                <span>{item.label}</span>
                                <span>{item.active ? "当前" : "切换"}</span>
                            </button>
                        ))}
                    </div>
                </section>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:320ms] rounded-[1.25rem] bg-white/65 p-4 text-[12px] text-muted-foreground ring-1 ring-black/[0.03]">
                    语言和地区会影响页面文案和部分活动推荐内容。
                </div>
            </div>
        </AppShell>
    )
}

