"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight, MapPin, Clock, Calendar as CalendarIcon } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { apiClient } from "@/lib/api-client"
import type { RegistrationRecord } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"]
const MONTHS = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"]

export default function CalendarPage() {
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([])
  const [today, setToday] = useState(() => {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    return now
  })
  const [currentDate, setCurrentDate] = useState(() => new Date(today))
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    let mounted = true
    apiClient.getMyRegistrations()
      .then((records) => {
        if (!mounted) return
        setRegistrations(records)
      })
      .catch(() => {
        if (!mounted) return
        setRegistrations([])
      })

    return () => {
      mounted = false
    }
  }, [])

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
    const syncToday = () => {
      const now = new Date()
      now.setHours(0, 0, 0, 0)
      setToday(now)
      setCurrentDate(new Date(now))
    }

    const now = new Date()
    const nextMidnight = new Date(now)
    nextMidnight.setDate(now.getDate() + 1)
    nextMidnight.setHours(0, 0, 0, 0)

    const timeout = window.setTimeout(() => {
      syncToday()
    }, nextMidnight.getTime() - now.getTime())

    return () => window.clearTimeout(timeout)
  }, [])

  const formatDateStr = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  const parseDateStr = (dateStr: string) => {
    const [year, month, day] = dateStr.split("-").map(Number)
    return new Date(year, month - 1, day)
  }

  // 获取当月的所有日期
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const days: (Date | null)[] = []

    // 填充月初空白
    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null)
    }

    // 填充当月日期
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i))
    }

    return days
  }, [currentDate])

  // 获取某天是否有活动
  const getActivitiesForDate = (date: Date) => {
    const dateStr = formatDateStr(date)
    return registrations.filter((item) => item.activity.date === dateStr)
  }

  const referenceDate = useMemo(() => {
    const base = selectedDate ? parseDateStr(selectedDate) : new Date()
    base.setHours(0, 0, 0, 0)
    return base
  }, [selectedDate])

  // 获取即将到来的活动（基于选中日期实时变化）
  const upcomingActivities = useMemo(() => {
    return registrations
      .map((record) => {
        const activityDate = parseDateStr(record.activity.date)
        activityDate.setHours(0, 0, 0, 0)
        const diffMs = activityDate.getTime() - referenceDate.getTime()
        const daysFromReference = Math.floor(diffMs / (1000 * 60 * 60 * 24))

        return {
          ...record,
          daysFromReference,
        }
      })
      .filter((activity) => activity.daysFromReference > 0)
      .sort((a, b) => a.daysFromReference - b.daysFromReference)
  }, [referenceDate, registrations])

  // 获取选中日期的活动
  const selectedDateActivities = useMemo(() => {
    if (!selectedDate) return []
    return registrations.filter((item) => item.activity.date === selectedDate)
  }, [registrations, selectedDate])

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
  }

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
  }

  const isToday = (date: Date) => formatDateStr(date) === formatDateStr(today)

  return (
    <AppShell>
      <div className="min-h-full pb-24 pt-4">
        <header className={cn(
          "sticky top-0 z-40 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "ios-glass bg-white/70 shadow-sm" : "bg-transparent"
        )}>
          <div className="flex min-h-[46px] items-end justify-between">
            <div className={cn("origin-left will-change-transform transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", scrolled ? "scale-[0.96]" : "scale-100")}>
              <h1 className="title-main ios-heading text-foreground">日历</h1>
              <p className={cn("mt-1 overflow-hidden text-[15px] font-medium text-muted-foreground/80 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", scrolled ? "max-h-0 -translate-y-1 opacity-0" : "max-h-8 translate-y-0 opacity-100")}>
                管理你的所有行程
              </p>
            </div>
          </div>
        </header>

        <div className="px-5">
          <div className="stagger-item [animation-delay:80ms] mb-4 mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              title="上一月"
              aria-label="上一月"
              className="ios-press flex h-[38px] w-[38px] items-center justify-center rounded-full bg-black/[0.03] text-foreground/70 active:bg-black/[0.06]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="text-[17px] font-semibold tracking-wide text-foreground">
              {currentDate.getFullYear()}年 {MONTHS[currentDate.getMonth()]}
            </h2>
            <button
              type="button"
              onClick={nextMonth}
              title="下一月"
              aria-label="下一月"
              className="ios-press flex h-[38px] w-[38px] items-center justify-center rounded-full bg-black/[0.03] text-foreground/70 active:bg-black/[0.06]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* 星期标题 */}
          <div className="stagger-item [animation-delay:120ms] mb-2 grid grid-cols-7 gap-1">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-1.5 text-center text-[12px] font-medium text-muted-foreground/60"
              >
                {day}
              </div>
            ))}
          </div>

          {/* 日历网格 */}
          <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:160ms] mb-8 grid grid-cols-7 gap-1 rounded-[1.5rem] p-3 ring-1 ring-black/[0.03]">
            {calendarDays.map((date, index) => {
              if (!date) {
                return <div key={`empty-${index}`} className="aspect-square" />
              }

              const dateStr = formatDateStr(date)
              const dayActivities = getActivitiesForDate(date)
              const hasActivity = dayActivities.length > 0
              const isSelected = selectedDate === dateStr
              const isTodayDate = isToday(date)

              return (
                <button
                  key={dateStr}
                  type="button"
                  onPointerUp={() => setSelectedDate(isSelected ? null : dateStr)}
                  className={cn(
                    "ios-press relative aspect-square flex flex-col items-center justify-center rounded-[1rem] transition-all",
                    isTodayDate && !isSelected && "bg-[#0A84FF]/10",
                    isSelected && "bg-[#0A84FF] text-white shadow-[0_6px_16px_-6px_rgba(10,132,255,0.6)] font-semibold scale-[1.05]",
                    !isSelected && !isTodayDate && "hover:bg-black/[0.03]",
                  )}
                >
                  <span className={cn(
                    "text-[15px] font-num",
                    isTodayDate && !isSelected && "text-[#0A84FF] font-semibold",
                    !isSelected && !isTodayDate && "text-foreground",
                  )}>
                    {date.getDate()}
                  </span>
                  {hasActivity && !isSelected && (
                    <span className={cn(
                      "absolute bottom-[5px] h-[5px] w-[5px] rounded-full",
                      isTodayDate ? "bg-[#0A84FF]" : "bg-muted-foreground/40"
                    )} />
                  )}
                </button>
              )
            })}
          </div>

          {/* 选中日期的活动 */}
          {selectedDate && selectedDateActivities.length > 0 && (
            <div className="stagger-item [animation-delay:200ms] mb-8">
              <h3 className="mb-3.5 text-[15px] font-semibold text-foreground">
                {selectedDate}
              </h3>
              <div className="space-y-3">
                {selectedDateActivities.map((myActivity) => {
                  const activity = myActivity.activity

                  return (
                    <Link
                      key={myActivity.id}
                      href={`/activities/${activity.id}`}
                      className="ios-glass ios-surface ios-elev-1 ios-press shrink-0 flex items-center gap-3.5 rounded-[1.25rem] p-3 ring-1 ring-black/[0.03] transition-all"
                    >
                      <img
                        src={activity.cover}
                        alt={activity.title}
                        width={52}
                        height={52}
                        className="h-[52px] w-[52px] rounded-[1rem] object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="line-clamp-1 text-[16px] font-semibold text-foreground">
                          {activity.title}
                        </h4>
                        <div className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground">
                          <Clock className="h-3 w-3 opacity-60" />
                          <span className="font-num text-[#FF9500] font-medium">{activity.time}</span>
                          <span className="h-[3px] w-[3px] rounded-full bg-muted-foreground/30" />
                          <MapPin className="h-3 w-3 opacity-60" />
                          <span className="line-clamp-1">{activity.location}</span>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          )}

          {/* 即将到来的活动 */}
          <div className="stagger-item [animation-delay:240ms]">
            <h3 className="mb-4 text-[17px] font-semibold text-foreground">
              {selectedDate ? `从这天起` : "近期安排"}
            </h3>

            {upcomingActivities.length > 0 ? (
              <div className="space-y-3.5">
                {upcomingActivities.map((myActivity) => {
                  const activity = myActivity.activity

                  return (
                    <Link
                      key={myActivity.id}
                      href={`/activities/${activity.id}`}
                      className="ios-glass ios-surface ios-elev-1 ios-press block rounded-[1.5rem] p-4 ring-1 ring-black/[0.03] transition-all"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#0A84FF]">
                            <CalendarIcon className="h-3.5 w-3.5" />
                            <span>{myActivity.daysFromReference === 1 ? '明天' : `${myActivity.daysFromReference}天后`}</span>
                            <span className="font-num opacity-70">· {activity.date}</span>
                          </div>
                          <h4 className="mt-2 line-clamp-1 text-[17px] font-semibold text-foreground leading-tight">
                            {myActivity.title}
                          </h4>
                          <div className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground/80">
                            <Clock className="h-3.5 w-3.5 opacity-70 shrink-0" />
                            <span className="font-num">{activity.time}</span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2 text-[13px] text-muted-foreground/80">
                            <MapPin className="h-3.5 w-3.5 opacity-70 shrink-0" />
                            <span className="line-clamp-1">{activity.location}</span>
                          </div>
                        </div>
                        <img
                          src={activity.cover}
                          alt={activity.title}
                          width={68}
                          height={68}
                          className="h-[68px] w-[68px] shrink-0 rounded-[1.125rem] object-cover ring-1 ring-black/[0.04]"
                        />
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="ios-glass ios-surface ios-elev-1 mt-4 flex flex-col items-center justify-center rounded-[1.5rem] px-4 py-12 text-center transition-all ring-1 ring-black/[0.03]">
                <CalendarIcon className="mb-3 h-10 w-10 text-muted-foreground/30" />
                <p className="text-[14px] text-muted-foreground/70">暂无即将开始的活动</p>
                <Link href="/" className="ios-press mt-3 text-[14px] font-medium text-[#0A84FF] active:text-[#0A84FF]/70">
                  去发现更多活动
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
