"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Bell, CalendarCheck, MessageSquare, Clock } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/components/auth/auth-provider"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import type { Message } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

const READ_MESSAGES_STORAGE_KEY = "readMessageIds"
const DEMO_PENDING_AUDIT_ACTIVITY_ID = "fake-B106"

const typeIcon = {
    system: Bell,
    registration: CalendarCheck,
    interaction: MessageSquare,
    review: CalendarCheck,
}

export default function MessageDetailPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const router = useRouter()
    const { profile } = useAuth()
    const { id } = use(params)
    const [message, setMessage] = useState<Message | null>(null)
    const [loading, setLoading] = useState(true)
    const [rating, setRating] = useState(5)
    const [reviewContent, setReviewContent] = useState("")
    const [error, setError] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [hasReviewedActivity, setHasReviewedActivity] = useState(false)
    const [scrolled, setScrolled] = useState(false)
    const displayUserName = profile?.name || "校园用户"

    useEffect(() => {
        let mounted = true
        setLoading(true)
        apiClient.getMessage(id)
            .then((result) => {
                if (!mounted) return
                setMessage(result)
            })
            .catch(() => {
                if (!mounted) return
                setMessage(null)
            })
            .finally(() => {
                if (!mounted) return
                setLoading(false)
            })
        return () => {
            mounted = false
        }
    }, [id])

    useEffect(() => {
        const container = document.getElementById("main-scroll-container")
        if (!container) return
        const onScroll = () => setScrolled(container.scrollTop > 10)
        container.addEventListener("scroll", onScroll, { passive: true })
        return () => container.removeEventListener("scroll", onScroll)
    }, [])

    useEffect(() => {
        if (typeof window === "undefined") {
            return
        }
        if (!message) {
            return
        }
        try {
            const raw = window.localStorage.getItem(READ_MESSAGES_STORAGE_KEY)
            const parsed = raw ? JSON.parse(raw) : []
            const readIds = Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : []
            if (!readIds.includes(id)) {
                readIds.push(id)
                window.localStorage.setItem(READ_MESSAGES_STORAGE_KEY, JSON.stringify(readIds))
            }
        } catch {
            window.localStorage.setItem(READ_MESSAGES_STORAGE_KEY, JSON.stringify([id]))
        }
        void apiClient.readMessage(id).catch(() => undefined)
    }, [id, message])

    useEffect(() => {
        if (!message?.activityId) {
            setHasReviewedActivity(false)
            return
        }

        let mounted = true
        apiClient.getActivityReviewStatus(message.activityId)
            .then((result) => {
                if (!mounted) return
                setHasReviewedActivity(Boolean(result.reviewed))
            })
            .catch(() => {
                if (!mounted) return
                setHasReviewedActivity(false)
            })

        return () => {
            mounted = false
        }
    }, [message?.activityId])

    if (loading) {
        return (
            <AppShell hideNav>
                <div className="flex min-h-screen items-center justify-center text-muted-foreground">消息加载中...</div>
            </AppShell>
        )
    }

    if (!message) {
        return (
            <AppShell hideNav>
                <div className="flex min-h-screen items-center justify-center text-muted-foreground">消息不存在</div>
            </AppShell>
        )
    }

    const Icon = typeIcon[message.type] || Bell
    const isReviewInvite = message.title.includes("评价邀请") || message.content.includes("活动评价")
    const isAuditMessage = message.title.includes("待审核") || message.activityId === DEMO_PENDING_AUDIT_ACTIVITY_ID

    const handleSubmitReview = async () => {
        if (isSubmitting) {
            return
        }
        const text = reviewContent.trim()
        if (!message.activityId) {
            return
        }
        if (rating < 1 || rating > 5) {
            setError("请选择 1-5 星评分")
            return
        }
        if (!text) {
            setError("请填写评价内容")
            return
        }

        if (hasReviewedActivity) {
            setError("该活动你已完成评价，无需重复提交")
            return
        }

        setIsSubmitting(true)
        try {
            const result = await apiClient.createActivityReview(message.activityId, { rating, content: text })
            if (result.duplicated) {
                setError("该活动你已完成评价，无需重复提交")
            }
            setHasReviewedActivity(true)
            setReviewContent("")
            router.push(`/activities/${message.activityId}#reviews`)
        } catch {
            setError("评价提交失败，请稍后重试")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <AppShell hideNav>
            <div
                className={cn(
                    "ios-glass sticky top-0 z-30 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    scrolled ? "border-b border-white/70 bg-white/75" : "bg-transparent"
                )}
            >
                <div className="stagger-item [animation-delay:40ms] flex min-h-[46px] items-center gap-2">
                    <SmartBackButton fallbackHref="/messages" ariaLabel="返回消息列表" />
                    <h1 className="title-sub text-foreground">消息详情</h1>
                </div>
            </div>

            <div className="content-rhythm px-4 py-4">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
                    <div className="mb-3 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-base font-semibold text-foreground">{message.title}</h2>
                            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                <span>{message.time}</span>
                            </div>
                        </div>
                    </div>

                    {message.type === "registration" && (
                        <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
                            <p className="text-base font-semibold text-primary">您已报名成功</p>
                            <p className="mt-1 text-sm text-muted-foreground">请按照活动安排准时到场，现场凭报名信息签到即可参加。</p>
                            <div className="mt-3 rounded-lg bg-background/80 p-3">
                                <p className="text-xs font-medium text-foreground">注意事项</p>
                                <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                                    <li>1. 建议提前 10-15 分钟到达活动地点完成签到。</li>
                                    <li>2. 如无法参加，请尽早在活动页取消报名，便于释放名额。</li>
                                    <li>3. 如有变更，系统会通过消息页第一时间通知您。</li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {isReviewInvite && !hasReviewedActivity && (
                        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                            <p className="text-base font-semibold text-amber-700">活动评价</p>
                            <p className="mt-1 text-sm text-muted-foreground">请为本次活动打分并留下你的真实体验。</p>

                            <div className="mt-3">
                                <p className="mb-2 text-xs font-medium text-foreground">评分</p>
                                <div className="flex items-center gap-1">
                                    {Array.from({ length: 5 }).map((_, index) => {
                                        const starValue = index + 1
                                        const active = rating >= starValue
                                        return (
                                            <button
                                                key={starValue}
                                                type="button"
                                                onClick={() => setRating(starValue)}
                                                className={`text-2xl leading-none ${active ? "text-amber-500" : "text-amber-200"}`}
                                                aria-label={`评分 ${starValue} 星`}
                                                title={`评分 ${starValue} 星`}
                                            >
                                                ★
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            <div className="mt-3">
                                <p className="mb-2 text-xs font-medium text-foreground">评价内容</p>
                                <textarea
                                    className="min-h-24 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                                    placeholder="写下你对活动组织、流程和体验的评价..."
                                    value={reviewContent}
                                    onChange={(event) => {
                                        setReviewContent(event.target.value)
                                        if (error) {
                                            setError("")
                                        }
                                    }}
                                    maxLength={300}
                                />
                                <p className="mt-1 text-right text-xs text-muted-foreground">{reviewContent.length}/300</p>
                            </div>

                            {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

                            <button
                                type="button"
                                onClick={handleSubmitReview}
                                disabled={isSubmitting}
                                className="mt-3 w-full rounded-lg bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
                            >
                                {isSubmitting ? "提交中..." : "提交评价并查看"}
                            </button>
                        </div>
                    )}

                    {isReviewInvite && hasReviewedActivity && (
                        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                            <p className="text-base font-semibold text-emerald-700">您已完成评价</p>
                            <p className="mt-1 text-sm text-muted-foreground">该活动的评价已经提交成功，每个活动仅可评价一次。</p>
                            {message.activityId && (
                                <Link
                                    href={`/activities/${message.activityId}#reviews`}
                                    className="mt-3 inline-flex rounded-lg bg-emerald-100 px-3 py-2 text-sm font-medium text-emerald-700"
                                >
                                    去查看我的评价
                                </Link>
                            )}
                        </div>
                    )}

                    <div className="rounded-xl bg-black/[0.03] p-4 text-sm leading-relaxed text-foreground">
                        {message.content}
                    </div>

                    {isAuditMessage && message.activityId && (
                        <Link
                            href={`/audit?activityId=${message.activityId}&messageId=${message.id}`}
                            className="ios-press mt-4 inline-flex rounded-lg bg-[#AF52DE]/10 px-3 py-2 text-sm font-medium text-[#AF52DE]"
                        >
                            进入审核页面
                        </Link>
                    )}

                    {message.activityId && (
                        <Link
                            href={`/activities/${message.activityId}`}
                            className="ios-press mt-4 inline-flex rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary"
                        >
                            查看关联活动
                        </Link>
                    )}
                </div>
            </div>
        </AppShell>
    )
}
