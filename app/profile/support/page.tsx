"use client"

import { useEffect, useState } from "react"
import { MessageCircleQuestion, PhoneCall } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import { cn } from "@/lib/utils"

const faqs = [
    { q: "活动报名后可以取消吗？", a: "支持在活动开始前取消，具体以活动说明为准。" },
    { q: "发布内容审核需要多久？", a: "通常在 24 小时内完成审核，高峰期可能略有延迟。" },
    { q: "为什么我的积分没有更新？", a: "积分会在活动状态同步后发放，建议刷新后重试。" },
]

export default function ProfileSupportPage() {
    const [scrolled, setScrolled] = useState(false)
    const [hint, setHint] = useState("")
    const [submittingCategory, setSubmittingCategory] = useState<string | null>(null)

    const createTicket = async (category: "chat" | "bug" | "suggestion" | "account" | "report", content?: string) => {
        if (submittingCategory) return
        setSubmittingCategory(category)
        try {
            const result = await apiClient.createSupportTicket({ category, content })
            setHint(`工单已创建：${result.ticketId}`)
        } catch {
            setHint("工单创建失败，请稍后重试")
        } finally {
            setSubmittingCategory(null)
        }
    }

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
                    <h1 className="title-sub text-foreground">反馈与客服</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-3 px-4 py-3">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <p className="text-sm font-semibold text-foreground">在线客服</p>
                    <p className="mt-1 text-xs text-muted-foreground">工作日 09:00 - 21:00，节假日 10:00 - 18:00</p>
                    <button
                        onClick={() => void createTicket("chat", "发起在线客服会话")}
                        disabled={submittingCategory === "chat"}
                        className="ios-press ios-vivid-pill mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-70"
                    >
                        <MessageCircleQuestion className="h-4 w-4" />
                        {submittingCategory === "chat" ? "处理中..." : "发起会话"}
                    </button>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:120ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <h2 className="mb-3 text-sm font-semibold text-foreground">常见问题</h2>
                    <div className="space-y-2">
                        {faqs.map((item, index) => (
                            <div key={item.q} className={cn("ios-press rounded-xl border border-white/65 bg-white/62 px-3 py-2.5", `[animation-delay:${140 + Math.min(index * 30, 220)}ms]`)}>
                                <p className="text-sm font-medium text-foreground leading-6">{item.q}</p>
                                <p className="mt-1 text-xs text-muted-foreground">{item.a}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:220ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <p className="text-sm font-medium text-foreground">客服电话</p>
                    <p className="mt-1 text-xs text-muted-foreground">400-800-2026</p>
                    <button
                        onClick={() => {
                            if (typeof window === "undefined") return
                            window.open("tel:4008002026", "_self")
                        }}
                        className="ios-press ios-chip mt-3 inline-flex items-center gap-2 rounded-xl border border-white/70 bg-white/70 px-3 py-2 text-xs font-medium text-foreground"
                    >
                        <PhoneCall className="h-4 w-4" />
                        拨打电话
                    </button>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:260ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <p className="text-sm font-semibold text-foreground">快捷反馈</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                        <button onClick={() => void createTicket("bug", "用户提交了 BUG 反馈")} className="ios-press rounded-xl bg-white/62 px-3 py-2.5 text-xs font-medium text-muted-foreground">提交 BUG</button>
                        <button onClick={() => void createTicket("suggestion", "用户提交了功能建议")} className="ios-press rounded-xl bg-white/62 px-3 py-2.5 text-xs font-medium text-muted-foreground">功能建议</button>
                        <button onClick={() => void createTicket("account", "用户提交了账号问题")} className="ios-press rounded-xl bg-white/62 px-3 py-2.5 text-xs font-medium text-muted-foreground">账号问题</button>
                        <button onClick={() => void createTicket("report", "用户提交了投诉举报")} className="ios-press rounded-xl bg-white/62 px-3 py-2.5 text-xs font-medium text-muted-foreground">投诉与举报</button>
                    </div>
                </div>

                {hint && (
                    <div className="ios-glass ios-surface ios-elev-1 rounded-[1.25rem] border border-white/70 bg-white/65 p-3 text-xs text-muted-foreground ring-1 ring-black/[0.03]">
                        {hint}
                    </div>
                )}
            </div>
        </AppShell>
    )
}


