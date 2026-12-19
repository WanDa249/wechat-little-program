"use client"

import { useEffect, useRef, useState, type MouseEvent } from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import { Home, CalendarDays, PlusCircle, MessageCircle, User } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/calendar", label: "日历", icon: CalendarDays },
  { href: "/publish", label: "发布", icon: PlusCircle, isCenter: true },
  { href: "/messages", label: "消息", icon: MessageCircle },
  { href: "/profile", label: "我的", icon: User },
]

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const activeIndex = navItems.findIndex((item) => {
    return pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href))
  })
  const normalizedActiveIndex = activeIndex >= 0 ? activeIndex : 0
  const [displayIndex, setDisplayIndex] = useState(normalizedActiveIndex)
  const [pendingIndex, setPendingIndex] = useState<number | null>(null)
  const navigationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (pendingIndex === null) {
      setDisplayIndex(normalizedActiveIndex)
      return
    }

    if (pendingIndex === normalizedActiveIndex) {
      setPendingIndex(null)
      setDisplayIndex(normalizedActiveIndex)
    }
  }, [normalizedActiveIndex, pendingIndex])

  useEffect(() => {
    return () => {
      if (navigationTimerRef.current) {
        clearTimeout(navigationTimerRef.current)
      }
    }
  }, [])

  const handleNavClick = (event: MouseEvent<HTMLAnchorElement>, href: string, targetIndex: number) => {
    const isModifiedClick = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
    if (isModifiedClick) return

    if (targetIndex === normalizedActiveIndex && pendingIndex === null) {
      return
    }

    event.preventDefault()

    setPendingIndex(targetIndex)
    setDisplayIndex(targetIndex)

    if (navigationTimerRef.current) {
      clearTimeout(navigationTimerRef.current)
    }

    navigationTimerRef.current = setTimeout(() => {
      router.push(href)
    }, 240)
  }

  // The capsule indicator slides first, then route transition starts.
  const indicatorClassName = [
    "translate-x-0",
    "translate-x-[100%]",
    "translate-x-[200%]",
    "translate-x-[300%]",
    "translate-x-[400%]",
  ][displayIndex]
  const visualActiveIndex = pendingIndex ?? normalizedActiveIndex

  return (
    <nav className="absolute bottom-1 left-2 right-2 z-50 rounded-[1.2rem] border border-white/88 bg-[linear-gradient(160deg,rgba(255,255,255,0.9)_0%,rgba(235,245,255,0.8)_56%,rgba(228,246,241,0.76)_100%)] px-2 py-1.5 shadow-[0_14px_28px_-24px_rgba(15,23,42,0.38)] backdrop-blur-md safe-area-inset-bottom sm:bottom-2 sm:left-3 sm:right-3">
      <div className="relative mx-auto flex h-[56px] max-w-lg items-center px-1">
        {/* Persistent, physical glass capsule that slides across */}
        <div
          className={cn(
            "pointer-events-none absolute inset-y-1.5 left-1 w-[calc((100%-0.5rem)/5)] transform-gpu will-change-transform rounded-[1rem] border border-white/90 bg-[rgba(255,255,255,0.98)] shadow-[0_4px_16px_-4px_rgba(10,132,255,0.3),0_1px_0_rgba(255,255,255,0.9)_inset,0_0_0_1px_rgba(255,255,255,0.4)_inset] backdrop-blur-2xl transition-transform duration-[560ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]",
            indicatorClassName,
            displayIndex === 2 ? "opacity-0" : "opacity-100"
          )}
        />

        {navItems.map((item, index) => {
          const isActive = visualActiveIndex === index
          const Icon = item.icon

          if (item.isCenter) {
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(event) => handleNavClick(event, item.href, index)}
                className="relative z-10 -mt-[18px] flex min-h-12 flex-1 flex-col items-center justify-center transition-transform duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-95"
              >
                <div className="multi-btn flex h-[52px] w-[52px] items-center justify-center rounded-[16px] shadow-lg transition-transform duration-300">
                  <Icon className="h-[24px] w-[24px] text-white" />
                </div>
                <span className="mt-1 text-[11px] font-semibold tracking-wide text-foreground/72">
                  {item.label}
                </span>
              </Link>
            )
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(event) => handleNavClick(event, item.href, index)}
              className={cn(
                "relative z-10 flex min-h-10 flex-1 transform-gpu flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-95",
                isActive ? "text-[#0A84FF]" : "text-foreground/58 hover:text-foreground/80"
              )}
            >
              <div className="relative flex items-center justify-center">
                <Icon className={cn("h-5 w-5 transition-all duration-[420ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]", isActive && "scale-[1.15] drop-shadow-sm")} />
              </div>
              <span className={cn("text-[11px] transition-all duration-[420ms]", isActive ? "font-semibold" : "")}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
