"use client"

import Image from "next/image"
import Link from "next/link"
import { MapPin, Calendar, Users, Navigation, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Activity } from "@/lib/domain-types"
import { InitialsAvatar } from "@/components/initials-avatar"

interface ActivityCardProps {
  activity: Activity
  variant?: "default" | "compact" | "horizontal" | "list" | "grid"
  showDistance?: boolean
  priority?: boolean
}

function formatDistance(meters?: number): string {
  if (!meters) return ""
  if (meters < 1000) return `${meters}m`
  return `${(meters / 1000).toFixed(1)}km`
}

function getActivityStatus(date: string) {
  const activityDate = new Date(date).getTime()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayTime = today.getTime()

  if (activityDate < todayTime) return "completed"
  if (activityDate === todayTime) return "ongoing"
  return "registering"
}

function getActivityStatusLabel(status: "registering" | "ongoing" | "completed") {
  if (status === "completed") return "已结束"
  if (status === "ongoing") return "进行中"
  return "报名中"
}

function getActivityStatusClass(status: "registering" | "ongoing" | "completed") {
  if (status === "completed") return "bg-slate-800/85 text-white"
  if (status === "ongoing") return "bg-amber-500/90 text-white"
  return "bg-primary/90 text-primary-foreground"
}

function hasLocation(location: string) {
  return location.trim().length > 0
}

export function ActivityCard({ activity, variant = "default", showDistance = false, priority = false }: ActivityCardProps) {
  const {
    id,
    title,
    cover,
    category,
    location,
    date,
    time,
    participants,
    maxParticipants,
    organizer,
    isHot,
    isNew,
    distance,
  } = activity
  const activityStatus = getActivityStatus(date)

  // 列表变体 - 用于关注页面
  if (variant === "list") {
    return (
      <Link
        href={`/activities/${id}`}
        className="card-size-md card-visibility-lazy card-interact card-gloss ios-surface multi-card lux-card ring-1 ring-white/70 shadow-[0_24px_44px_-28px_rgba(15,23,42,0.42)] flex gap-4 rounded-xl p-3 transition-shadow"
      >
        <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg">
          <Image src={cover} alt={title} fill sizes="96px" loading={priority ? "eager" : "lazy"} className="object-cover" />
          {isHot && (
            <span className="absolute left-1 top-1 rounded ios-chip px-1.5 py-0.5 text-[10px] font-medium text-[#ff3b30]">
              热门
            </span>
          )}
          <span className={cn("absolute bottom-1 right-1 rounded ios-hairline px-1.5 py-0.5 text-[10px] font-medium", getActivityStatusClass(activityStatus))}>
            {getActivityStatusLabel(activityStatus)}
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-between py-0.5">
          <div>
            <h3 className="line-clamp-2 font-medium text-foreground">{title}</h3>
            <div className="mt-1.5 flex items-center gap-2">
              <InitialsAvatar name={organizer.name} size={16} className="text-[7px] shadow-none" />
              <span className="text-xs text-muted-foreground">{organizer.name}</span>
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>{date} {time}</span>
              </div>
              {showDistance && distance && (
                <div className="flex items-center gap-1 text-primary">
                  <Navigation className="h-3 w-3" />
                  <span>{formatDistance(distance)}</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Users className="h-3 w-3" />
              <span>{participants}人</span>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // 紧凑变体 - 用于距离分组显示
  if (variant === "compact") {
    return (
      <Link
        href={`/activities/${id}`}
        className="card-size-md card-visibility-lazy card-interact card-gloss ios-surface multi-card lux-card ring-1 ring-white/70 shadow-[0_22px_40px_-28px_rgba(15,23,42,0.4)] flex items-center gap-3 rounded-xl p-3 transition-shadow"
      >
        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md">
          <Image src={cover} alt={title} fill sizes="64px" loading={priority ? "eager" : "lazy"} className="object-cover" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="line-clamp-1 text-sm font-medium text-foreground">{title}</h3>
          {hasLocation(location) && (
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span className="line-clamp-1">{location}</span>
            </div>
          )}
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            <span>{date}</span>
            {showDistance && distance && (
              <span className="flex items-center gap-0.5 text-primary">
                <Navigation className="h-3 w-3" />
                {formatDistance(distance)}
              </span>
            )}
          </div>
        </div>
      </Link>
    )
  }

  // 网格变体 - 双列显示
  if (variant === "grid") {
    return (
      <Link
        href={`/activities/${id}`}
        className="card-size-lg card-visibility-lazy card-interact card-gloss ios-surface multi-card lux-card ring-1 ring-white/70 shadow-[0_24px_44px_-28px_rgba(15,23,42,0.42)] group block overflow-hidden rounded-xl transition-shadow"
      >
        <div className="relative aspect-[4/3] overflow-hidden">
          <Image
            src={cover}
            alt={title}
            fill
            sizes="(max-width: 430px) 50vw, 220px"
            loading={priority ? "eager" : "lazy"}
            className="object-cover transition-transform group-hover:scale-105"
          />
          <div className="absolute left-2 top-2 flex max-w-[calc(100%-0.5rem)] flex-wrap gap-1 pr-10">
            {isHot && (
              <span className="rounded ios-chip px-1.5 py-0.5 text-[10px] font-medium text-[#ff3b30]">
                热门
              </span>
            )}
            {isNew && (
              <span className="rounded ios-chip px-1.5 py-0.5 text-[10px] font-medium text-[#0A84FF]">
                最新
              </span>
            )}
          </div>
        </div>
        <div className="p-3">
          <h3 className="line-clamp-2 text-sm font-medium text-foreground">{title}</h3>
          {hasLocation(location) && (
            <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              <span className="line-clamp-1">{location}</span>
            </div>
          )}
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{date}</span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Users className="h-3 w-3" />
              {participants}人
            </span>
          </div>
        </div>
      </Link>
    )
  }

  if (variant === "horizontal") {
    return (
      <Link
        href={`/activities/${id}`}
        className="card-size-md card-visibility-lazy card-interact card-gloss ios-surface multi-card lux-card ring-1 ring-white/70 shadow-[0_22px_40px_-28px_rgba(15,23,42,0.4)] flex gap-3 rounded-xl p-3 transition-shadow"
      >
        <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md">
          <Image src={cover} alt={title} fill sizes="80px" loading={priority ? "eager" : "lazy"} className="object-cover" />
          {isHot && (
            <span className="absolute left-1 top-1 rounded ios-chip px-1.5 py-0.5 text-[10px] font-medium text-[#ff3b30]">
              热门
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col justify-between py-0.5">
          <div>
            <h3 className="line-clamp-1 font-medium text-foreground">{title}</h3>
            {hasLocation(location) && (
              <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                <span className="line-clamp-1">{location}</span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{date} {time}</span>
          </div>
        </div>
      </Link>
    )
  }

  // 默认变体 - 大卡片
  return (
    <Link
      href={`/activities/${id}`}
      className="card-visibility-lazy card-interact card-gloss ios-surface multi-card lux-card ring-1 ring-white/70 shadow-[0_26px_46px_-28px_rgba(15,23,42,0.42)] group block overflow-hidden rounded-xl transition-shadow"
    >
      <div className="relative aspect-[16/9] overflow-hidden">
        <Image
          src={cover}
          alt={title}
          fill
          sizes="(max-width: 430px) 100vw, 420px"
          loading={priority ? "eager" : "lazy"}
          className="object-cover transition-transform group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/40 to-transparent" />
        <div className="absolute left-3 top-3 flex max-w-[calc(100%-0.75rem)] flex-wrap gap-2 pr-14">
          <span className="ios-chip rounded-full px-2.5 py-1 text-xs font-medium text-foreground">
            {category}
          </span>
          {isHot && (
            <span className="ios-chip rounded-full px-2.5 py-1 text-xs font-medium text-[#ff3b30]">
              热门
            </span>
          )}
          {isNew && (
            <span className="ios-chip rounded-full px-2.5 py-1 text-xs font-medium text-[#0A84FF]">
              最新
            </span>
          )}
        </div>
        <span className={cn("absolute bottom-3 right-3 max-w-[42%] truncate rounded-full ios-hairline px-2.5 py-1 text-xs font-medium backdrop-blur-sm", getActivityStatusClass(activityStatus))}>
          {getActivityStatusLabel(activityStatus)}
        </span>
      </div>
      <div className="ios-body space-y-3 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="ios-heading line-clamp-2 text-[1.12rem] text-foreground">{title}</h3>
          <span className="ios-icon-badge mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/55 px-2.5 py-1.5">
          <div className="ios-caption flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-4 w-4 flex-shrink-0" />
            <span className="line-clamp-1">{location}</span>
          </div>
          <span className="ios-caption truncate text-muted-foreground">{organizer.name}</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="ios-caption flex items-center gap-1.5 rounded-lg bg-white/46 px-2 py-1.5 text-muted-foreground">
            <Calendar className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{date} {time}</span>
          </div>
          <div className="ios-caption flex items-center gap-1.5 rounded-lg bg-white/46 px-2 py-1.5 text-muted-foreground">
            <Users className="h-4 w-4 flex-shrink-0" />
            <span>{participants}/{maxParticipants} 人</span>
          </div>
          {showDistance && distance && (
            <div className="ios-caption col-span-2 flex items-center gap-1.5 rounded-lg bg-white/46 px-2 py-1.5 text-muted-foreground">
              <Navigation className="h-4 w-4 flex-shrink-0" />
              <span>{formatDistance(distance)}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
