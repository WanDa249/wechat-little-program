"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Bell,
  CalendarCheck,
  MessageSquare,
  ChevronRight,
  Settings
} from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/components/auth/auth-provider"
import { apiClient } from "@/lib/api-client"
import type { Message } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

const DEMO_PENDING_AUDIT_ACTIVITY_ID = "fake-B106"

const READ_MESSAGES_STORAGE_KEY = "readMessageIds"

function getReadMessageIds() {
  if (typeof window === "undefined") {
    return new Set<string>()
  }
  const raw = window.localStorage.getItem(READ_MESSAGES_STORAGE_KEY)
  if (!raw) {
    return new Set<string>()
  }
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return new Set<string>()
    }
    return new Set<string>(parsed.filter((id) => typeof id === "string"))
  } catch {
    return new Set<string>()
  }
}

function persistReadMessageId(messageId: string) {
  if (typeof window === "undefined") {
    return
  }
  const current = getReadMessageIds()
  current.add(messageId)
  window.localStorage.setItem(READ_MESSAGES_STORAGE_KEY, JSON.stringify(Array.from(current)))
}

const messageCategories = [
  {
    id: "system",
    name: "系统通知",
    icon: Bell,
    cardClass: "message-card-system",
    iconClass: "message-card-icon-system",
    textClass: "message-card-text-system",
  },
  {
    id: "registration",
    name: "报名进度",
    icon: CalendarCheck,
    cardClass: "message-card-registration",
    iconClass: "message-card-icon-registration",
    textClass: "message-card-text-registration",
  },
  {
    id: "interaction",
    name: "互动消息",
    icon: MessageSquare,
    cardClass: "message-card-interaction",
    iconClass: "message-card-icon-interaction",
    textClass: "message-card-text-interaction",
  },
]

export default function MessagesPage() {
  const { profile } = useAuth()
  const [activeTab, setActiveTab] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [scrolled, setScrolled] = useState(false)

  const unreadCount = messages.filter((message) => !message.read).length

  const categories = useMemo(() => {
    return messageCategories.map((category) => ({
      ...category,
      unread: messages.filter((message) => message.type === category.id && !message.read).length,
    }))
  }, [messages])

  const filteredMessages = activeTab
    ? messages.filter(m => m.type === activeTab)
    : messages

  useEffect(() => {
    const container = document.getElementById("main-scroll-container")
    if (!container) return
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(container.scrollTop > 50)
          ticking = false
        })
        ticking = true
      }
    }
    container.addEventListener("scroll", handleScroll, { passive: true })
    return () => container.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    let mounted = true

    const loadMessages = async () => {
      try {
        const list = await apiClient.getMessages()
        if (mounted) {
          setMessages(list)
        }
      } catch {
        if (mounted) {
          setMessages([])
        }
      }
    }

    void loadMessages()

    const syncReadState = () => {
      const readIds = getReadMessageIds()
      setMessages((current) => current.map((message) => (
        readIds.has(message.id) ? { ...message, read: true } : message
      )))
    }

    syncReadState()
    window.addEventListener("focus", syncReadState)
    document.addEventListener("visibilitychange", syncReadState)

    return () => {
      mounted = false
      window.removeEventListener("focus", syncReadState)
      document.removeEventListener("visibilitychange", syncReadState)
    }
  }, [profile?.id])

  const handleMarkAllRead = async () => {
    setMessages((current) => {
      current.forEach((message) => persistReadMessageId(message.id))
      return current.map((message) => ({ ...message, read: true }))
    })
    try {
      await apiClient.readAllMessages()
    } catch {
      // keep local optimistic state
    }
  }

  const handleOpenMessage = async (messageId: string) => {
    persistReadMessageId(messageId)
    setMessages((current) => current.map((message) => (
      message.id === messageId ? { ...message, read: true } : message
    )))
    try {
      await apiClient.readMessage(messageId)
    } catch {
      // keep local optimistic state
    }
  }

  return (
    <AppShell>
      <div className="min-h-full pb-24 pt-4">
        <header className={cn(
          "sticky top-0 z-40 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "ios-glass bg-white/70 shadow-sm" : "bg-transparent"
        )}>
          <div className="flex min-h-[46px] items-end justify-between">
            <div className={cn("origin-left will-change-transform transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", scrolled ? "scale-[0.96]" : "scale-100")}>
              <h1 className="title-main ios-heading text-foreground">消息</h1>
              <p className={cn("mt-1 overflow-hidden text-[15px] font-medium text-muted-foreground/80 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", scrolled ? "max-h-0 -translate-y-1 opacity-0" : "max-h-8 translate-y-0 opacity-100")}>
                最新通知与动态
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onPointerUp={handleMarkAllRead}
                  className="ios-press flex h-[34px] items-center justify-center rounded-full bg-[#0A84FF]/10 px-3.5 text-[13px] font-bold text-[#0A84FF] active:bg-[#0A84FF]/20"
                >
                  全部已读
                </button>
              )}
              <Link
                href="/messages/settings"
                className="ios-press flex h-[34px] w-[34px] items-center justify-center rounded-full bg-black/[0.03] text-foreground/70 active:bg-black/[0.06]"
              >
                <Settings className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </header>

        <div className="px-5">
          {/* 消息分类入口 */}
          <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] mb-8 grid grid-cols-3 gap-2 rounded-[1.5rem] bg-white/60 p-2.5 ring-1 ring-black/[0.03]">
            {categories.map((category, index) => {
              const Icon = category.icon
              const isActive = activeTab === category.id

              return (
                <button
                  key={category.id}
                  type="button"
                  onPointerUp={() => setActiveTab(isActive ? null : category.id)}
                  className={cn(
                    "ios-press relative flex w-full flex-col items-center gap-2 rounded-[1.125rem] py-3 transition-[transform,opacity,box-shadow,background-color] duration-200",
                    category.cardClass,
                    isActive
                      ? "shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08)] ring-1 ring-white/60"
                      : "ring-1 ring-white/30 hover:shadow-[0_2px_10px_-6px_rgba(15,23,42,0.18)]",
                  )}
                >
                  <div className={cn(
                    "flex h-[42px] w-[42px] items-center justify-center rounded-full",
                    category.iconClass,
                    isActive && "ring-1 ring-white/70"
                  )}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className={cn(
                    "text-[12px] font-semibold",
                    category.textClass,
                    isActive && "drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]"
                  )}>
                    {category.name}
                  </span>
                  {category.unread > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF3B30] px-1 text-[11px] font-bold text-white shadow-sm font-num ring-2 ring-white/50">
                      {category.unread}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* 消息列表区头部 */}
          <div className="flex items-center justify-between mb-4 stagger-item [animation-delay:120ms]">
            <h2 className="text-[17px] font-semibold text-foreground">
              {activeTab
                ? messageCategories.find(c => c.id === activeTab)?.name
                : "全部消息"
              }
            </h2>
            <span className="text-[13px] font-medium text-muted-foreground/60 font-num">
              共 {filteredMessages.length} 条
            </span>
          </div>

          {filteredMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 stagger-item [animation-delay:160ms]">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-black/[0.03]">
                <Bell className="h-8 w-8 text-black/10" />
              </div>
              <p className="text-[15px] font-semibold text-muted-foreground/60">暂无消息</p>
              <p className="mt-1 text-[13px] font-medium text-muted-foreground/40">当有新消息时会展示在这里</p>
            </div>
          ) : (
            <div className="space-y-3 pb-8">
              {filteredMessages.map((message, index) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  onOpen={() => handleOpenMessage(message.id)}
                  animationDelayClass={`[animation-delay:${160 + Math.min(index * 30, 600)}ms]`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}

function MessageItem({
  message,
  onOpen,
  animationDelayClass,
}: {
  message: Message & { userId?: string }
  onOpen: () => void
  animationDelayClass: string
}) {
  const typeConfig: Record<string, { icon: typeof Bell; color: string }> = {
    system: { icon: Bell, color: "bg-[#0A84FF]/10 text-[#0A84FF]" },
    registration: { icon: CalendarCheck, color: "bg-[#34C759]/10 text-[#34C759]" },
    interaction: { icon: MessageSquare, color: "bg-[#FF9500]/10 text-[#FF9500]" },
    review: { icon: CalendarCheck, color: "bg-[#AF52DE]/10 text-[#AF52DE]" },
  }

  const config = typeConfig[message.type] || typeConfig.system
  const Icon = config.icon
  const isReviewInvite = message.title.includes("评价邀请") || message.content.includes("活动评价")
  const isAuditMessage = message.title.includes("待审核") || message.activityId === DEMO_PENDING_AUDIT_ACTIVITY_ID
  const messageHref = isAuditMessage
    ? `/audit?activityId=${message.activityId || DEMO_PENDING_AUDIT_ACTIVITY_ID}&messageId=${message.id}`
    : message.type === "registration" || message.type === "review" || isReviewInvite
      ? `/messages/${message.id}`
      : message.activityId
        ? `/activities/${message.activityId}`
        : `/messages/${message.id}`

  return (
    <Link
      onPointerUp={onOpen}
      onClick={onOpen}
      href={messageHref}
      className={cn(
        "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex items-start gap-3.5 rounded-[1.25rem] p-4 ring-1 ring-black/[0.03]",
        !message.read && "bg-[#0A84FF]/[0.08] ring-[#0A84FF]/20",
        animationDelayClass
      )}
    >
      <div className="relative mt-1">
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.85rem]",
            config.color,
            !message.read ? "bg-opacity-20 shadow-sm" : "bg-opacity-10 opacity-70"
          )}
        >
          <Icon className={cn("h-5 w-5", !message.read ? "opacity-100" : "opacity-70")} />
        </div>
        {!message.read && (
          <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#FF3B30] ring-2 ring-white"></span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3
            className={cn(
              "truncate text-[16px] leading-[1.2]",
              !message.read ? "font-bold text-foreground" : "font-semibold text-muted-foreground/90"
            )}
          >
            {message.title}
          </h3>
          <span className="shrink-0 font-num text-[12px] font-medium text-muted-foreground/60">
            {message.time}
          </span>
        </div>
        <p
          className={cn(
            "mt-1.5 line-clamp-2 text-[14px] leading-[1.35] tracking-wide",
            !message.read ? "text-muted-foreground" : "text-muted-foreground/60"
          )}
        >
          {message.content}
        </p>
        <div className="mt-3 flex items-center text-[13px] font-semibold text-[#0A84FF]">
          查看详情
          <ChevronRight className="ml-1 h-3.5 w-3.5" />
        </div>
      </div>
    </Link>
  )
}
