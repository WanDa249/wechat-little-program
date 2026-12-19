"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight, Shield, Bell, Globe2, Lock, CircleHelp } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { useAuth } from "@/components/auth/auth-provider"
import { cn } from "@/lib/utils"

const settings = [
    { label: "账号与安全", href: "/profile/edit", icon: Shield },
    { label: "消息通知", href: "/messages/settings", icon: Bell },
    { label: "隐私权限", href: "/profile/privacy", icon: Lock },
    { label: "语言与地区", href: "/profile/language", icon: Globe2 },
    { label: "帮助与反馈", href: "/profile/support", icon: CircleHelp },
]

export default function ProfileSettingsPage() {
    const router = useRouter()
    const { logout } = useAuth()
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
                    <h1 className="title-sub text-foreground">设置</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-4 px-4 py-4">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] overflow-hidden rounded-[1.25rem] bg-white/65 ring-1 ring-black/[0.03]">
                    {settings.map((item, index) => {
                        const Icon = item.icon
                        return (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={cn(
                                    "ios-press flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-black/[0.03]",
                                    index > 0 ? "border-t border-white/65" : ""
                                )}
                            >
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0A84FF]/10">
                                    <Icon className="h-5 w-5 text-[#0A84FF]" />
                                </div>
                                <span className="flex-1 text-[14px] text-foreground">{item.label}</span>
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            </Link>
                        )
                    })}
                </div>

                <button
                    type="button"
                    onClick={() => {
                        logout()
                        router.replace("/auth/login")
                    }}
                    className="ios-press ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:120ms] w-full rounded-[1.1rem] bg-[#FF3B30]/10 py-3 text-[14px] font-medium text-[#FF3B30] ring-1 ring-[#FF3B30]/10"
                >
                    退出登录
                </button>
            </div>
        </AppShell>
    )
}


