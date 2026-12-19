"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Activity } from "@/lib/domain-types"

export function BannerCarousel({ activities }: { activities: Activity[] }) {
  const [current, setCurrent] = useState(0)
  const featuredActivities = activities.slice(0, 5)
  const featuredCount = featuredActivities.length
  const safeIndex = featuredCount > 0 ? current % featuredCount : 0
  const currentActivity = featuredActivities[safeIndex] ?? null

  const next = useCallback(() => {
    if (featuredCount <= 1) {
      return
    }
    setCurrent((prev) => (prev + 1) % featuredCount)
  }, [featuredCount])

  useEffect(() => {
    if (featuredCount === 0) {
      setCurrent(0)
      return
    }
    setCurrent((prev) => (prev >= featuredCount ? 0 : prev))
  }, [featuredCount])

  useEffect(() => {
    if (featuredCount <= 1) {
      return
    }
    const timer = setInterval(next, 4000)
    return () => clearInterval(timer)
  }, [featuredCount, next])

  if (!currentActivity) {
    return null
  }

  return (
    <div className="v2-panel relative mx-4 mt-4 overflow-hidden rounded-[1.45rem] animate-fade-soft">
      <Link href={`/activities/${currentActivity.id}`} className="block p-3">
        <article key={currentActivity.id} className="relative overflow-hidden rounded-[1.1rem] animate-fade-soft">
          <div className="relative aspect-[16/8] overflow-hidden">
            <Image
              src={currentActivity.cover}
              alt={currentActivity.title}
              fill
              className="object-cover animate-slow-zoom"
              priority={current === 0}
              loading={current === 0 ? "eager" : "lazy"}
              sizes="(max-width: 430px) 100vw, 430px"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/52 via-foreground/8 to-transparent" />
            <div className="absolute left-4 top-4 rounded-full border border-white/85 bg-white/82 px-3 py-1 text-xs font-semibold text-[#0A84FF] backdrop-blur-sm">
              精选活动
            </div>
            <div className="absolute bottom-3 left-4 right-4 rounded-2xl border border-white/55 bg-[linear-gradient(120deg,rgba(10,132,255,0.82)_0%,rgba(48,167,255,0.8)_42%,rgba(185,167,255,0.74)_72%,rgba(102,212,200,0.76)_100%)] px-3 py-2.5 backdrop-blur-sm">
              <h3 className="line-clamp-1 text-base font-semibold text-white drop-shadow-sm">{currentActivity.title}</h3>
            </div>
          </div>
        </article>
      </Link>

      <button
        type="button"
        onClick={() => {
          if (featuredCount <= 1) return
          setCurrent((prev) => (prev - 1 + featuredCount) % featuredCount)
        }}
        aria-label="上一张活动卡片"
        className="ios-press absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-white/85 bg-white/90 p-2 text-[#0A84FF] shadow-lg backdrop-blur-sm transition-transform"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={() => {
          if (featuredCount <= 1) return
          setCurrent((prev) => (prev + 1) % featuredCount)
        }}
        aria-label="下一张活动卡片"
        className="ios-press absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/85 bg-white/90 p-2 text-[#0A84FF] shadow-lg backdrop-blur-sm transition-transform"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-4 right-4 flex gap-1.5">
        {featuredActivities.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              current === i
                ? "w-5 bg-white"
                : "w-2 bg-white/55"
            )}
            aria-label={`切换到第 ${i + 1} 张图片`}
          />
        ))}
      </div>
    </div>
  )
}
