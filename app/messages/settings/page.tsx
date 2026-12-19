"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Bell, ShieldCheck, Volume2, Smartphone, Moon } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { cn } from "@/lib/utils"

const settingGroups = [
    {
        title: "通知开关",
        items: [
            { label: "系统通知", desc: "活动审核、平台公告", icon: Bell, enabled: true },
            { label: "报名进度", desc: "审核结果、活动提醒", icon: ShieldCheck, enabled: true },
            { label: "互动消息", desc: "点赞、评论与回复", icon: Volume2, enabled: false },
        ],
    },
    {
        title: "显示与体验",
        items: [
            { label: "消息预览", desc: "锁屏显示消息摘要", icon: Smartphone, enabled: true },
            { label: "夜间免打扰", desc: "22:00 - 08:00 静默通知", icon: Moon, enabled: false },
        ],
    },
]

export default function MessageSettingsPage() {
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
                    "ios-glass sticky top-0 z-30 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    scrolled ? "border-b border-white/70 bg-white/75" : "bg-transparent"
                )}
            >
                <div className="stagger-item [animation-delay:40ms] flex min-h-[46px] items-center gap-2">
                    <SmartBackButton fallbackHref="/messages" ariaLabel="返回消息页" />
                    <h1 className="title-sub text-foreground">消息设置</h1>
                </div>
            </div>

            <div className="space-y-5 px-4 py-4">
                {settingGroups.map((group, groupIndex) => (
                    <section key={group.title} className={cn("stagger-item", `[animation-delay:${80 + groupIndex * 40}ms]`)}>
                        <h2 className="mb-2 text-sm font-medium text-muted-foreground">{group.title}</h2>
                        <div className="ios-glass ios-surface ios-elev-1 overflow-hidden rounded-[1.2rem] bg-white/65 ring-1 ring-black/[0.03]">
                            {group.items.map((item, index) => {
                                const Icon = item.icon
                                return (
                                    <div
                                        key={item.label}
                                        className={cn("ios-press flex items-center gap-3 px-4 py-3", index > 0 ? "border-t border-white/65" : "")}
                                    >
                                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0A84FF]/10">
                                            <Icon className="h-5 w-5 text-[#0A84FF]" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-foreground">{item.label}</p>
                                            <p className="text-xs text-muted-foreground">{item.desc}</p>
                                        </div>
                                        <button
                                            aria-label={item.enabled ? `关闭${item.label}` : `开启${item.label}`}
                                            className={`h-6 w-11 rounded-full p-0.5 transition-colors ${item.enabled ? "bg-primary" : "bg-muted"}`}
                                        >
                                            <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${item.enabled ? "translate-x-5" : "translate-x-0"}`} />
                                        </button>
                                    </div>
                                )
                            })}
                        </div>
                    </section>
                ))}
            </div>
        </AppShell>
    )
}

