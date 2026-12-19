"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Settings,
  ChevronRight,
  CalendarDays,
  FileText,
  Heart,
  Star,
  Gift,
  Headphones,
  UserCircle,
  Award,
  ShieldCheck,
} from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/components/auth/auth-provider"
import { InitialsAvatar } from "@/components/initials-avatar"
import { apiClient } from "@/lib/api-client"
import { cn } from "@/lib/utils"

export default function ProfilePage() {
  const { profile } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [joinedActivities, setJoinedActivities] = useState(0)
  const [publishedActivities, setPublishedActivities] = useState(0)
  const [favoriteActivities, setFavoriteActivities] = useState(0)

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
    Promise.all([
      apiClient.getMyRegistrations(),
      apiClient.getPublishHistory(),
      apiClient.getMyFavorites(),
    ]).then(([registrations, publishes, favorites]) => {
      if (!mounted) return
      setJoinedActivities(registrations.length)
      setPublishedActivities(publishes.length)
      setFavoriteActivities(favorites.length)
    }).catch(() => {
      if (!mounted) return
      setJoinedActivities(0)
      setPublishedActivities(0)
      setFavoriteActivities(0)
    })

    return () => {
      mounted = false
    }
  }, [])

  const menuGroups = [
    {
      title: "我的活动",
      items: [
        { icon: CalendarDays, label: "我的报名", href: "/profile/registrations", badge: joinedActivities > 0 ? String(joinedActivities) : "" },
        { icon: FileText, label: "我的发布", href: "/profile/published", badge: publishedActivities > 0 ? String(publishedActivities) : "" },
        { icon: Heart, label: "我的收藏", href: "/profile/favorites", badge: favoriteActivities > 0 ? String(favoriteActivities) : "" },
      ]
    },
    {
      title: "权益中心",
      items: [
        { icon: Star, label: "积分与等级", href: "/profile/points" },
        { icon: Gift, label: "权益兑换", href: "/profile/rewards" },
        { icon: Award, label: "我的勋章", href: "/profile/badges" },
      ]
    },
    {
      title: "更多",
      items: [
        { icon: UserCircle, label: "个人资料", href: "/profile/edit" },
        { icon: Headphones, label: "反馈与客服", href: "/profile/support" },
        { icon: Settings, label: "设置中心", href: "/profile/settings" },
      ]
    }
  ]

  const name = profile?.name || "校园用户"
  const level = profile?.level || 1
  const points = profile?.points ?? 0
  const followers = profile?.followers ?? 0
  const following = profile?.following ?? 0

  const displayName = profile?.name || name
  const displayAvatar = profile?.avatar || ""
  const displayPoints = profile?.points ?? points
  const isOfficial = profile?.role === "official"
  return (
    <AppShell>
      <div className="min-h-full flex flex-col pt-6 pb-20 bg-[radial-gradient(120%_90%_at_0%_0%,#FFE5F3_0%,#F6F0FF_32%,#EDF7FF_68%,#F7FBFF_100%)]">

        <header className={cn(
          "sticky top-0 z-40 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "ios-glass bg-white/70 shadow-sm" : "bg-transparent"
        )}>
          <div className="flex min-h-[46px] items-end justify-between">
            <h1 className={cn("title-main ios-heading bg-[linear-gradient(95deg,#FF97C6_0%,#B6A6FF_45%,#8AD6FF_100%)] bg-clip-text text-transparent origin-left will-change-transform transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", scrolled ? "scale-[0.96]" : "scale-100")}>
              我的
            </h1>
            <Link
              href="/profile/settings"
              className="ios-press flex h-[34px] w-[34px] items-center justify-center rounded-full bg-black/5 text-foreground transition-all active:bg-black/15"
            >
              <Settings className="h-5 w-5" />
            </Link>
          </div>

        </header>

        <div className="px-5">
          {/* 用户信息与数据总览合并面板 */}
          <div className="stagger-item [animation-delay:80ms] mb-8 mt-2">
            <div className="ios-glass ios-surface ios-elev-1 ios-press relative flex flex-col rounded-[2rem] bg-[linear-gradient(130deg,rgba(255,45,122,0.14)_0%,rgba(162,89,255,0.18)_52%,rgba(0,166,255,0.14)_100%)] p-5 ring-1 ring-white/55 overflow-hidden shadow-[0_20px_40px_-20px_rgba(122,92,255,0.28)]">

              {/* 上半：头像与信息 */}
              <div className="relative z-10 flex items-center gap-4 mb-5">
                <div className="relative drop-shadow-sm">
                  <InitialsAvatar
                    name={displayName}
                    imageUrl={displayAvatar}
                    isOfficial={isOfficial}
                    size={72}
                    className="h-[72px] w-[72px] rounded-[1.25rem] border-[2px] border-white"
                  />
                  <span className="absolute -bottom-2 -right-2 flex h-6 items-center justify-center rounded-full bg-[#FFE35A] px-2 text-[11px] font-bold text-[#3A2A00] ring-2 ring-white shadow-sm">
                    Lv.{level}
                  </span>
                </div>
                <div className="flex-1">
                  <h2 className="text-[20px] font-bold tracking-wide text-foreground">{displayName}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    {isOfficial ? (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5 text-[#D69B00]" />
                        官方账号（可直接被关注）
                      </>
                    ) : (
                      <>个人账号（Lv.3 起可被关注）</>
                    )}
                  </p>
                  <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-black/5 px-2.5 py-1 text-[12px] font-semibold text-muted-foreground transition-colors active:bg-black/10">
                    <Star className="h-[14px] w-[14px] fill-[#FFB800] text-[#FFB800]" />
                    <span className="font-num">{displayPoints} 积分</span>
                    <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                  </div>
                </div>
              </div>

              {/* 分割线 */}
              <div className="h-px bg-white/35 mb-5 mx-2" />

              {/* 下半：四大统计数据 */}
              <div className="grid grid-cols-4 gap-2 relative z-10">
                <Link href="/profile/registrations" className="flex flex-col items-center justify-center rounded-xl bg-white/32 py-2 transition-transform active:scale-95">
                  <span className="font-num text-[22px] font-bold text-[#7C2D95]">{joinedActivities}</span>
                  <span className="mt-1 text-[11px] font-medium text-[#5D4A7A]">已参加</span>
                </Link>
                <Link href="/profile/published" className="flex flex-col items-center justify-center rounded-xl bg-white/32 py-2 transition-transform active:scale-95">
                  <span className="font-num text-[22px] font-bold text-[#1D4ED8]">{publishedActivities}</span>
                  <span className="mt-1 text-[11px] font-medium text-[#375485]">已发布</span>
                </Link>
                <Link href="/profile/followers" className="flex flex-col items-center justify-center rounded-xl bg-white/32 py-2 transition-transform active:scale-95">
                  <span className="font-num text-[22px] font-bold text-[#0F766E]">{followers}</span>
                  <span className="mt-1 text-[11px] font-medium text-[#2E6A66]">粉丝</span>
                </Link>
                <Link href="/profile/following" className="flex flex-col items-center justify-center rounded-xl bg-white/32 py-2 transition-transform active:scale-95">
                  <span className="font-num text-[22px] font-bold text-[#C2410C]">{following}</span>
                  <span className="mt-1 text-[11px] font-medium text-[#8C4F2B]">关注</span>
                </Link>
              </div>

              {/* 卡片顶层光泽 */}
              <div className="absolute right-0 top-0 -mr-10 -mt-10 h-32 w-32 rounded-full bg-[#FFD1E7]/40 blur-3xl animate-pulse pointer-events-none" />
              <div className="absolute bottom-0 left-0 -mb-10 -ml-10 h-32 w-32 rounded-full bg-[#7AD3FF]/35 blur-3xl pointer-events-none" />
              <div className="absolute inset-y-0 -right-24 w-40 rotate-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.38),transparent)] animate-[pulse_2.4s_ease-in-out_infinite] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-br from-white/35 via-white/10 to-transparent pointer-events-none" />
            </div>
          </div>

          {/* 菜单列表 */}
          <div className="space-y-6">
            {menuGroups.map((group, groupIndex) => (
              <div key={group.title} className={cn("stagger-item", `[animation-delay:${160 + groupIndex * 40}ms]`)}>
                <h3 className="mb-2.5 ml-2 text-[13px] font-bold text-[#3B2A58] tracking-wide">
                  {group.title}
                </h3>
                <div className="ios-glass ios-surface ios-elev-1 overflow-hidden rounded-[1.5rem] ring-1 ring-black/[0.05] shadow-[0_14px_28px_-24px_rgba(15,23,42,0.45)]">
                  {group.items.map((item, index) => {
                    const Icon = item.icon
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "ios-press relative flex items-center gap-3.5 bg-white/55 px-4 py-3.5 transition-all hover:bg-white/92 active:scale-[0.99] active:bg-black/[0.03]",
                          index > 0 && "before:absolute before:left-[52px] before:right-0 before:top-0 before:h-px before:bg-black/[0.04]"
                        )}
                      >
                        <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[0.72rem] bg-[#0A84FF]/12 text-[#0A84FF] shadow-[inset_0_0_0_1px_rgba(10,132,255,0.18)]">
                          <Icon className="h-[18px] w-[18px]" />
                        </div>
                        <span className="flex-1 text-[16px] font-medium text-foreground">{item.label}</span>
                        {item.badge && (
                          <span className="rounded-full bg-[#FF3B30] px-2 py-0.5 font-num text-[12px] font-bold text-white shadow-sm">
                            {item.badge}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* 版本信息 */}
          <div className="pb-4 pt-10 text-center stagger-item [animation-delay:280ms]">
            <p className="font-num text-[12px] font-medium text-muted-foreground/40">Version 1.0.0</p>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
