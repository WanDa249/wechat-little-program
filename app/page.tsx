"use client"

import { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AppShell } from "@/components/app-shell"
import { SearchBar } from "@/components/home/search-bar"
import { BannerCarousel } from "@/components/home/banner-carousel"
import { HomeTabs, TabType, FilterType } from "@/components/home/home-tabs"
import { ActivityCard } from "@/components/activity-card"
import { InitialsAvatar } from "@/components/initials-avatar"
import { useAuth } from "@/components/auth/auth-provider"
import { apiClient } from "@/lib/api-client"
import { activityCategoryMap } from "@/lib/catalog"
import type { Activity } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

function parseActivityTimestamp(date: string, time = "") {
  const normalized = `${date || ""} ${time || ""}`.trim().replace(/-/g, "/")
  const ms = new Date(normalized).getTime()
  return Number.isFinite(ms) ? ms : Number.MAX_SAFE_INTEGER
}

function getActivityStatus(date: string) {
  const activityDate = parseActivityTimestamp(date)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayTime = today.getTime()

  if (activityDate < todayTime) return "completed"
  if (activityDate === todayTime) return "ongoing"
  return "registering"
}

export default function HomePage() {
  const router = useRouter()
  const { profile } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>("discover")
  const [activeFilter, setActiveFilter] = useState<FilterType>("distance")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedFollowOrg, setSelectedFollowOrg] = useState("all")
  const [activities, setActivities] = useState<Activity[]>([])
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const container = document.getElementById("main-scroll-container")
    if (!container) return

    let animationFrame = 0
    let latestScrolled = container.scrollTop > 50

    const updateScrollState = () => {
      animationFrame = 0
      const nextScrolled = container.scrollTop > 50

      if (nextScrolled !== latestScrolled) {
        latestScrolled = nextScrolled
        setScrolled(nextScrolled)
      }
    }

    const handleScroll = () => {
      if (animationFrame !== 0) return
      animationFrame = window.requestAnimationFrame(updateScrollState)
    }

    handleScroll()
    container.addEventListener("scroll", handleScroll, { passive: true })

    return () => {
      container.removeEventListener("scroll", handleScroll)

      if (animationFrame !== 0) {
        window.cancelAnimationFrame(animationFrame)
      }
    }
  }, [])

  useEffect(() => {
    let mounted = true
    apiClient.getActivities()
      .then((result) => {
        if (!mounted) return
        setActivities(result.list || [])
      })
      .catch(() => {
        if (!mounted) return
        setActivities([])
      })
    return () => {
      mounted = false
    }
  }, [])

  const visibleActivities = useMemo(() => {
    return activities
  }, [activities])

  const todayStr = useMemo(() => {
    const d = new Date()
    return new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(d)
  }, [])

  const displayUserName = profile?.name || "校园用户"
  const displayUserAvatar = profile?.avatar || ""
  const followingOrganizations = profile?.followingOrganizations ?? []

  const followedOrganizations = useMemo(() => {
    const organizationMap = new Map(
      visibleActivities.map((activity) => [
        activity.organization.id,
        {
          ...activity.organization,
          latestActivityAt: 0,
        },
      ])
    )

    return Array.from(organizationMap.values())
      .filter((org) => followingOrganizations.includes(org.id))
      .map((org) => {
        const orgActivities = visibleActivities.filter((activity) => activity.organization.id === org.id)
        const latestActivity = orgActivities
          .slice()
          .sort(
            (a, b) =>
              parseActivityTimestamp(b.date, b.time) -
              parseActivityTimestamp(a.date, a.time)
          )[0]

        return {
          ...org,
          latestActivityAt: latestActivity ? parseActivityTimestamp(latestActivity.date, latestActivity.time) : 0,
        }
      })
      .sort((a, b) => b.latestActivityAt - a.latestActivityAt)
  }, [followingOrganizations, visibleActivities])

  const filteredActivities = useMemo(() => {
    let activities = [...visibleActivities]

    if (activeTab === "following") {
      activities = activities.filter((activity) => followingOrganizations.includes(activity.organization.id))

      if (selectedFollowOrg !== "all") {
        activities = activities.filter((activity) => activity.organization.id === selectedFollowOrg)
      }

      activities.sort((a, b) => {
        if (activeFilter === "distance") {
          return (a.distance || Number.MAX_SAFE_INTEGER) - (b.distance || Number.MAX_SAFE_INTEGER)
        }

        return (
          parseActivityTimestamp(a.date, a.time) -
          parseActivityTimestamp(b.date, b.time)
        )
      })

      return activities
    }

    if (selectedCategory !== "all") {
      const targetCategory = activityCategoryMap[selectedCategory]
      activities = activities.filter(
        (a) => a.category === targetCategory || a.category === selectedCategory
      )
    }

    if (activeFilter === "distance") {
      activities.sort((a, b) => (a.distance || 0) - (b.distance || 0))
    } else {
      activities.sort(
        (a, b) =>
          parseActivityTimestamp(a.date, a.time) -
          parseActivityTimestamp(b.date, b.time)
      )
    }

    return activities
  }, [activeTab, activeFilter, followingOrganizations, selectedCategory, selectedFollowOrg, visibleActivities])

  const followActivityGroups = useMemo(() => {
    return filteredActivities.reduce(
      (groups, activity) => {
        groups[getActivityStatus(activity.date)].push(activity)
        return groups
      },
      {
        ongoing: [] as typeof visibleActivities,
        registering: [] as typeof visibleActivities,
        completed: [] as typeof visibleActivities,
      }
    )
  }, [filteredActivities])

  const handleActivityClick = (activity: Activity) => {
    router.push(`/activities/${activity.id}`)
  }

  const cardDelayClasses = [
    "[animation-delay:0ms]",
    "[animation-delay:60ms]",
    "[animation-delay:120ms]",
    "[animation-delay:180ms]",
    "[animation-delay:240ms]",
    "[animation-delay:280ms]",
  ]

  return (
    <AppShell>
      <div className="page-wall-home min-h-full pt-4 sm:pt-6">
        <header className={cn(
          "sticky top-0 z-40 mb-2 px-4 py-1.5 transition-[background-color,box-shadow,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "ios-glass bg-white/70 shadow-sm" : "bg-transparent"
        )}>
          <div className="flex min-h-[46px] animate-fade-soft items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 mb-0.5">
                {todayStr}
              </p>
              <h1 className="title-main text-foreground">
                活动
              </h1>
            </div>
            <div className="ios-press ios-breathe rounded-full ring-2 ring-white/80 shadow-md">
              <InitialsAvatar
                name={displayUserName}
                imageUrl={displayUserAvatar}
                size={42}
                className="h-[42px] w-[42px] text-[13px]"
              />
            </div>
          </div>
        </header>

        <div className="px-4 mb-4 mt-2">
          <SearchBar />
        </div>

        <HomeTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          activities={visibleActivities}
          onActivitySelect={handleActivityClick}
        />

        {activeTab === "discover" && <BannerCarousel activities={visibleActivities} />}

        {/* 关注模式 */}
        {activeTab === "following" && (
          <div className="p-4">
            <div className="coord-surface coord-elev mb-4 space-y-3 rounded-2xl p-3">
              <div className="flex items-center justify-between">
                <h3 className="title-sub text-foreground">关注账号</h3>
                <span className="text-meta text-muted-foreground">按最新发布</span>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedFollowOrg("all")}
                  className="flex min-w-16 flex-col items-center gap-1"
                >
                  <div className={cn(
                    "ios-surface ios-elev-1 flex h-14 w-14 items-center justify-center rounded-full border transition-colors",
                    selectedFollowOrg === "all" ? "border-[#0A84FF]" : "border-white/80"
                  )}>
                    <span className="text-sm font-bold text-foreground">全部</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">全部</span>
                </button>
                {followedOrganizations.map((org) => (
                  <button
                    key={org.id}
                    onClick={() => setSelectedFollowOrg(org.id)}
                    className="flex min-w-16 flex-col items-center gap-1"
                  >
                    <div className={cn(
                      "ios-surface ios-elev-1 flex h-14 w-14 items-center justify-center rounded-full border transition-colors",
                      selectedFollowOrg === org.id ? "border-[#0A84FF]" : "border-white/80"
                    )}>
                      <InitialsAvatar name={org.name} size={56} className="h-14 w-14 text-[14px]" />
                    </div>
                    <span className="w-16 truncate text-[11px] font-medium text-muted-foreground">{org.name}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveFilter("distance")}
                  className={cn(
                    "ios-press rounded-full px-3 py-1.5 text-xs transition-colors",
                    activeFilter === "distance"
                      ? "ios-vivid-pill"
                      : "bg-white/82 text-muted-foreground"
                  )}
                >
                  按距离
                </button>
                <button
                  onClick={() => setActiveFilter("time")}
                  className={cn(
                    "ios-press rounded-full px-3 py-1.5 text-xs transition-colors",
                    activeFilter === "time"
                      ? "ios-vivid-pill"
                      : "bg-white/82 text-muted-foreground"
                  )}
                >
                  按时间
                </button>
              </div>
            </div>

            {filteredActivities.length > 0 ? (
              <div className="space-y-6">
                {(["ongoing", "registering", "completed"] as const).map((status) => {
                  const items = followActivityGroups[status]
                  if (items.length === 0) return null

                  const statusLabel = {
                    ongoing: "进行中",
                    registering: "报名中",
                    completed: "已结束",
                  }[status]

                  return (
                    <div key={status} className="ios-surface ios-elev-2 space-y-3 rounded-2xl border border-white/85 p-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium text-foreground">{statusLabel}</h4>
                        <span className="text-xs text-muted-foreground">{items.length} 个活动</span>
                      </div>
                      <div className="space-y-4">
                        {items.map((activity, index) => (
                          <div key={activity.id} className={`stagger-item ${cardDelayClasses[index] ?? "[animation-delay:240ms]"}`}>
                            <ActivityCard
                              activity={activity}
                              variant="list"
                              showDistance
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                  <svg className="h-8 w-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <h3 className="mb-1 font-semibold text-foreground">暂无关注的活动</h3>
                <p className="text-sm text-muted-foreground">去发现页关注账号</p>
              </div>
            )}
          </div>
        )}

        {activeTab === "discover" && (
          <div className="p-4">
            <div className="ios-surface multi-bg ios-elev-2 ios-breathe space-y-4 rounded-[1.25rem] border border-white/85 p-2.5">
              {filteredActivities.map((activity, index) => (
                <div key={activity.id} className={`stagger-item ${cardDelayClasses[index] ?? "[animation-delay:240ms]"}`}>
                  <ActivityCard
                    activity={activity}
                    variant="default"
                    showDistance
                    priority={index === 0}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="h-6" />
      </div>
    </AppShell>
  )
}
