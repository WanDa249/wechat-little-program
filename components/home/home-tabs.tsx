"use client"

import { useMemo, useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { ChevronDown, Compass, Heart, Map, X } from "lucide-react"
import { MiniMap } from "@/components/home/mini-map"
import { cn } from "@/lib/utils"
import { activityCategories, schoolZones } from "@/lib/catalog"
import type { Activity } from "@/lib/domain-types"

function useScrollDirection() {
  const [scrollDirection, setScrollDirection] = useState<"up" | "down">("up")

  useEffect(() => {
    const scrollContainer = document.getElementById('main-scroll-container')
    if (!scrollContainer) return

    let lastScrollY = scrollContainer.scrollTop
    let ticking = false
    let latestDirection: "up" | "down" = "up"

    const updateScrollDir = () => {
      const scrollY = scrollContainer.scrollTop
      // 加大滑动阈值，让隐藏和呼出的判定更果断
      if (Math.abs(scrollY - lastScrollY) < 10 && scrollY > 70) {
        lastScrollY = scrollY > 0 ? scrollY : 0
        ticking = false
        return
      }

      // 距离顶部 70px 以内绝对呼出展开
      const nextDirection: "up" | "down" = scrollY < 70 ? "up" : scrollY > lastScrollY ? "down" : "up"

      if (nextDirection !== latestDirection) {
        latestDirection = nextDirection
        setScrollDirection(nextDirection)
      }

      lastScrollY = scrollY > 0 ? scrollY : 0
      ticking = false
    }

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollDir)
        ticking = true
      }
    }

    onScroll()
    scrollContainer.addEventListener("scroll", onScroll, { passive: true })
    return () => scrollContainer.removeEventListener("scroll", onScroll)
  }, [])

  return scrollDirection
}

export type TabType = "following" | "discover"
export type FilterType = "distance" | "time"

interface HomeTabsProps {
  activeTab: TabType
  onTabChange: (tab: TabType) => void
  activeFilter: FilterType
  onFilterChange: (filter: FilterType) => void
  selectedCategory: string
  onCategoryChange: (category: string) => void
  activities: Activity[]
  onActivitySelect: (activity: Activity) => void
}

export function HomeTabs({
  activeTab,
  onTabChange,
  activeFilter,
  onFilterChange,
  selectedCategory,
  onCategoryChange,
  activities,
  onActivitySelect
}: HomeTabsProps) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [selectedZone, setSelectedZone] = useState("all")
  const [mapOpen, setMapOpen] = useState(false)
  const [mapCategory, setMapCategory] = useState(selectedCategory)
  const [mapSelectedActivity, setMapSelectedActivity] = useState<Activity | null>(null)
  const [portalReady, setPortalReady] = useState(false)
  const scrollDirection = useScrollDirection()

  useEffect(() => {
    setPortalReady(true)
  }, [])

  useEffect(() => {
    const scrollContainer = document.getElementById("main-scroll-container")
    if (!scrollContainer) return

    const shouldLockScroll = sheetOpen || mapOpen
    const previousOverflowY = scrollContainer.style.overflowY
    const previousOverscrollBehavior = scrollContainer.style.overscrollBehavior

    if (shouldLockScroll) {
      scrollContainer.style.overflowY = "hidden"
      scrollContainer.style.overscrollBehavior = "contain"
    }

    return () => {
      scrollContainer.style.overflowY = previousOverflowY
      scrollContainer.style.overscrollBehavior = previousOverscrollBehavior
    }
  }, [sheetOpen, mapOpen])

  const handleDiscoverClick = () => {
    onTabChange("discover")
  }

  const closeSheet = () => {
    setSheetOpen(false)
    setMapOpen(false)
  }

  const panelActivities = useMemo(() => {
    let list = [...activities]

    if (selectedCategory !== "all") {
      const categoryMap: Record<string, string> = {
        "outdoor": "户外运动",
        "business": "商业活动",
        "culture": "文化艺术",
        "parent-child": "亲子活动",
        "fitness": "运动健身",
        "social": "社交聚会",
        "lecture": "学术讲座",
        "volunteer": "志愿公益",
        "music": "音乐演出",
        "club": "社团招新",
        "contest": "竞赛活动",
        "movie": "电影放映",
        "handmade": "手作工坊"
      }
      list = list.filter(item => item.category === categoryMap[selectedCategory])
    }

    if (selectedZone !== "all") {
      list = list.filter(item => item.zone === selectedZone)
    }

    if (activeFilter === "distance") {
      list.sort((a, b) => (a.distance || Number.MAX_SAFE_INTEGER) - (b.distance || Number.MAX_SAFE_INTEGER))
    } else {
      list.sort((a, b) => new Date(`${a.date} ${a.time}`).getTime() - new Date(`${b.date} ${b.time}`).getTime())
    }

    return list
  }, [activities, selectedCategory, activeFilter, selectedZone])

  const mapActivities = useMemo(() => {
    let list = [...activities]

    if (mapCategory !== "all") {
      const categoryMap: Record<string, string> = {
        "outdoor": "户外运动",
        "business": "商业活动",
        "culture": "文化艺术",
        "parent-child": "亲子活动",
        "fitness": "运动健身",
        "social": "社交聚会",
        "lecture": "学术讲座",
        "volunteer": "志愿公益",
        "music": "音乐演出",
        "club": "社团招新",
        "contest": "竞赛活动",
        "movie": "电影放映",
        "handmade": "手作工坊"
      }
      list = list.filter(item => item.category === categoryMap[mapCategory])
    }

    if (selectedZone !== "all") {
      list = list.filter(item => item.zone === selectedZone)
    }

    if (activeFilter === "distance") {
      list.sort((a, b) => (a.distance || Number.MAX_SAFE_INTEGER) - (b.distance || Number.MAX_SAFE_INTEGER))
    } else {
      list.sort((a, b) => new Date(`${a.date} ${a.time}`).getTime() - new Date(`${b.date} ${b.time}`).getTime())
    }

    return list
  }, [activities, mapCategory, activeFilter, selectedZone])

  useEffect(() => {
    if (!mapOpen) {
      setMapSelectedActivity(null)
      return
    }

    if (mapActivities.length === 0) {
      setMapSelectedActivity(null)
      return
    }

    setMapSelectedActivity((current) => {
      if (current && mapActivities.some((item) => item.id === current.id)) {
        return current
      }
      return mapActivities[0]
    })
  }, [mapOpen, mapActivities])

  return (
    <>
      <div className={cn(
        "sticky z-30 px-4 py-1.5 transition-[opacity,transform] duration-[260ms]",
        // 缩回时（down）果断隐藏：位移拉大、加入快速 ease-in 曲线
        scrollDirection === "down"
          ? "top-[82px] -translate-y-12 scale-95 opacity-0 pointer-events-none ease-in"
          // 呼出时（up）完整展示：带上 iOS spring 的回弹并准确定位在搜索栏下方留出呼吸距
          : "top-[82px] translate-y-0 scale-100 opacity-100 ease-[cubic-bezier(0.34,1.4,0.64,1)]"
      )}>
        <div className="v2-panel flex items-center justify-between gap-2 rounded-[1.15rem] border border-white/75 p-1 shadow-[0_12px_24px_-20px_rgba(15,23,42,0.36)]">
          <button
            onClick={() => onTabChange("following")}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 rounded-[0.95rem] px-3 py-2 text-center text-[16px] font-semibold transition-all duration-200",
              activeTab === "following"
                ? "v2-segment text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.92)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Heart className={cn("h-3.5 w-3.5", activeTab === "following" ? "text-primary" : "text-muted-foreground/80")} />
            关注
          </button>

          <button
            onClick={handleDiscoverClick}
            className={cn(
              "relative flex flex-1 items-center justify-center gap-1.5 rounded-[0.95rem] px-3 py-2 text-[16px] font-semibold transition-all duration-200",
              activeTab === "discover"
                ? "v2-segment text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.92)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Compass className={cn("h-3.5 w-3.5", activeTab === "discover" ? "text-primary" : "text-muted-foreground/80")} />
            发现
            {activeTab === "discover" && (
              <>
                <ChevronDown
                  onClick={(event) => {
                    event.stopPropagation()
                    if (activeTab === "discover") {
                      setSheetOpen(!sheetOpen)
                    }
                  }}
                  className={cn(
                    "h-4 w-4 cursor-pointer transition-transform hover:text-primary",
                    sheetOpen && "rotate-180"
                  )}
                />
              </>
            )}
          </button>
        </div>
      </div>

      {portalReady && createPortal(
        <>
          <div
            className={cn(
              "fixed top-0 bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 transition-opacity duration-[220ms]",
              sheetOpen && activeTab === "discover"
                ? "bg-[rgba(10,18,35,0.18)] opacity-100 pointer-events-auto backdrop-blur-[0.5px]"
                : "opacity-0 pointer-events-none"
            )}
            onClick={closeSheet}
          />

          <div
            className={cn(
              "fixed left-1/2 top-0 z-50 w-full max-h-[54dvh] max-w-[430px] -translate-x-1/2 overflow-hidden rounded-b-3xl border-b border-white/75 bg-[linear-gradient(180deg,rgba(252,254,255,0.97)_0%,rgba(239,247,255,0.92)_54%,rgba(234,248,244,0.9)_100%)] transition-[opacity,transform] duration-[260ms] will-change-transform shadow-[0_24px_44px_-28px_rgba(15,23,42,0.44)] backdrop-blur-[14px]",
              sheetOpen && activeTab === "discover"
                ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                : "opacity-0 -translate-y-2 scale-[0.985] pointer-events-none"
            )}
          >
            <div className="flex items-center justify-between border-b border-white/75 bg-white/34 px-4 py-3.5">
              <h3 className="ios-heading text-[17px] font-semibold tracking-tight text-foreground">发现筛选</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMapOpen((value) => !value)}
                  aria-label={mapOpen ? "关闭地图" : "打开地图"}
                  className={cn(
                    "ios-press ios-surface flex h-9 items-center gap-1.5 rounded-full border border-white/70 px-3 text-xs font-semibold",
                    mapOpen ? "ios-vivid-pill text-white" : "bg-white/66 text-foreground/78"
                  )}
                >
                  <Map className="h-4 w-4" />
                  地图
                </button>
                <button
                  onClick={closeSheet}
                  aria-label="关闭筛选面板"
                  className="ios-press ios-surface flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/66"
                >
                  <X className="h-4 w-4 text-foreground/78" />
                </button>
              </div>
            </div>

            <div className="h-[calc(54dvh-57px)] overflow-hidden p-3">
              <div className="mb-3 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button
                  onClick={() => setSelectedZone("all")}
                  className={cn(
                    "ios-press h-9 shrink-0 rounded-full border border-white/70 px-4 text-sm font-semibold whitespace-nowrap",
                    selectedZone === "all"
                      ? "ios-vivid-pill text-white"
                      : "ios-chip border border-white/70 bg-white/66 text-foreground/72"
                  )}
                >
                  全部区域
                </button>
                {schoolZones.map((zone) => (
                  <button
                    key={zone.id}
                    onClick={() => setSelectedZone(zone.id)}
                    className={cn(
                      "ios-press h-9 shrink-0 rounded-full border border-white/70 px-4 text-sm font-semibold whitespace-nowrap",
                      selectedZone === zone.id
                        ? "ios-vivid-pill text-white"
                        : "ios-chip border border-white/70 bg-white/66 text-foreground/72"
                    )}
                  >
                    {zone.name}
                  </button>
                ))}
              </div>

              <div className="grid h-[calc(54dvh-122px)] min-h-0 grid-cols-[78px_1fr] gap-2 overflow-hidden">
                <div className="h-full min-h-0 overflow-y-auto rounded-2xl border border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.72)_0%,rgba(244,250,255,0.64)_100%)] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {activityCategories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => onCategoryChange(category.id)}
                      className={cn(
                        "ios-press mb-1 flex h-9 w-full items-center justify-center rounded-xl px-1 text-[11px] font-semibold leading-none transition-colors last:mb-0",
                        selectedCategory === category.id
                          ? "border border-[rgba(10,132,255,0.2)] bg-[linear-gradient(120deg,rgba(10,132,255,0.18),rgba(72,168,255,0.12))] text-primary"
                          : "text-foreground/72 hover:bg-white/56"
                      )}
                    >
                      <span className="line-clamp-2 break-words text-center">{category.name}</span>
                    </button>
                  ))}
                </div>

                <div className="h-full min-h-0 space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs font-semibold text-muted-foreground">活动列表</p>
                    <div className="inline-flex rounded-full border border-white/75 bg-white/78 p-0.5 shadow-[0_12px_26px_-20px_rgba(15,23,42,0.35)]">
                      <button
                        onClick={() => onFilterChange("distance")}
                        className={cn(
                          "inline-flex h-7 w-[68px] items-center justify-center rounded-full px-2 text-[11px] font-semibold leading-[1] tracking-[0.01em] transition-all",
                          activeFilter === "distance"
                            ? "bg-[linear-gradient(118deg,#0a84ff_0%,#3faeff_100%)] text-white shadow-[0_10px_20px_-14px_rgba(10,132,255,0.75),inset_0_1px_0_rgba(255,255,255,0.28)]"
                            : "text-foreground/70"
                        )}
                      >
                        距离
                      </button>
                      <button
                        onClick={() => onFilterChange("time")}
                        className={cn(
                          "inline-flex h-7 w-[68px] items-center justify-center rounded-full px-2 text-[11px] font-semibold leading-[1] tracking-[0.01em] transition-all",
                          activeFilter === "time"
                            ? "bg-[linear-gradient(118deg,#0a84ff_0%,#3faeff_100%)] text-white shadow-[0_10px_20px_-14px_rgba(10,132,255,0.75),inset_0_1px_0_rgba(255,255,255,0.28)]"
                            : "text-foreground/70"
                        )}
                      >
                        时间
                      </button>
                    </div>
                  </div>

                  <div className="max-h-[calc(54dvh-220px)] min-h-0 space-y-2 overflow-y-auto pr-0.5">
                    {panelActivities.map((activity) => (
                      <button
                        key={activity.id}
                        onClick={() => {
                          onActivitySelect(activity)
                          closeSheet()
                        }}
                        className="ios-press grid w-full grid-cols-[58px_1fr_auto] items-center gap-2 rounded-2xl border border-white/70 bg-[linear-gradient(145deg,rgba(255,255,255,0.8),rgba(240,248,255,0.62))] p-2 text-left shadow-[0_10px_20px_-18px_rgba(15,23,42,0.34),inset_0_1px_0_rgba(255,255,255,0.56)] transition-colors hover:bg-white/86"
                      >
                        <div className="relative h-[58px] w-[58px] overflow-hidden rounded-xl border border-white/70 bg-white/75">
                          <img src={activity.cover} alt={activity.title} className="h-full w-full object-cover" />
                        </div>

                        <div className="min-w-0">
                          <div className="truncate text-[14px] font-semibold text-foreground">{activity.title}</div>
                          <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{activity.date} {activity.time}</div>
                          {activity.location.trim() && (
                            <div className="truncate text-[11px] text-muted-foreground">{activity.location}</div>
                          )}
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <span className="max-w-[70px] truncate rounded-lg border border-[rgba(10,132,255,0.25)] bg-[rgba(10,132,255,0.13)] px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            {activity.organization.name}
                          </span>
                          <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            报名
                          </span>
                        </div>
                      </button>
                    ))}

                    {panelActivities.length === 0 && (
                      <div className="flex h-24 items-center justify-center text-sm text-muted-foreground">
                        当前分类下暂无活动
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {mapOpen && (
            <div className="fixed inset-0 z-[70] bg-transparent" onClick={closeSheet}>
              <div
                className="absolute inset-0 left-1/2 w-full max-w-[430px] -translate-x-1/2 overflow-hidden"
                onClick={(event) => event.stopPropagation()}
              >
                <MiniMap activities={mapActivities} onActivityClick={setMapSelectedActivity} expanded />

                <div className="absolute left-0 top-0 z-20 h-full w-[72px] border-r border-white/70 bg-white/64 px-2 py-16 shadow-[inset_-1px_0_0_rgba(255,255,255,0.65)]">
                  {activityCategories.map((category) => (
                    <button
                      key={`full-${category.id}`}
                      onClick={() => setMapCategory(category.id)}
                      className={cn(
                        "ios-press mb-2 flex h-10 w-full items-center justify-center rounded-xl px-1 text-[11px] font-semibold leading-tight transition-colors last:mb-0",
                        mapCategory === category.id
                          ? "bg-[rgba(10,132,255,0.16)] text-primary"
                          : "bg-white/72 text-foreground/72"
                      )}
                    >
                      <span className="line-clamp-2 break-words text-center">{category.name}</span>
                    </button>
                  ))}
                </div>

                <div className="absolute right-3 top-3 z-30 flex items-center gap-2">
                  <div className="inline-flex h-9 items-center rounded-full border border-white/70 bg-white/80 p-0.5 shadow-[0_10px_24px_-18px_rgba(15,23,42,0.35)]">
                    <button
                      onClick={() => onFilterChange("distance")}
                      className={cn(
                        "inline-flex h-8 w-[74px] items-center justify-center rounded-full px-2.5 text-xs font-semibold leading-[1] tracking-[0.01em]",
                        activeFilter === "distance"
                          ? "bg-[linear-gradient(118deg,#0a84ff_0%,#3faeff_100%)] text-white shadow-[0_10px_20px_-14px_rgba(10,132,255,0.75),inset_0_1px_0_rgba(255,255,255,0.28)]"
                          : "text-foreground/70"
                      )}
                    >
                      距离
                    </button>
                    <button
                      onClick={() => onFilterChange("time")}
                      className={cn(
                        "inline-flex h-8 w-[74px] items-center justify-center rounded-full px-2.5 text-xs font-semibold leading-[1] tracking-[0.01em]",
                        activeFilter === "time"
                          ? "bg-[linear-gradient(118deg,#0a84ff_0%,#3faeff_100%)] text-white shadow-[0_10px_20px_-14px_rgba(10,132,255,0.75),inset_0_1px_0_rgba(255,255,255,0.28)]"
                          : "text-foreground/70"
                      )}
                    >
                      时间
                    </button>
                  </div>

                  <button
                    onClick={() => setMapOpen(false)}
                    className="ios-press flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-white/80 shadow-[0_10px_24px_-18px_rgba(15,23,42,0.35)]"
                    aria-label="关闭地图"
                  >
                    <X className="h-4 w-4 text-foreground/78" />
                  </button>
                </div>

                <div className="absolute left-[84px] right-3 bottom-3 z-30 rounded-2xl border border-white/70 bg-white/82 p-3 shadow-[0_18px_32px_-24px_rgba(15,23,42,0.45)]">
                  <p className="text-xs font-semibold text-foreground/80">地图上的活动</p>
                  {mapSelectedActivity ? (
                    <div className="mt-2 grid grid-cols-[56px_1fr_auto] items-center gap-2">
                      <div className="h-14 w-14 overflow-hidden rounded-xl border border-white/70 bg-white/70">
                        <img src={mapSelectedActivity.cover} alt={mapSelectedActivity.title} className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-foreground">{mapSelectedActivity.title}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{mapSelectedActivity.organization.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{mapSelectedActivity.date} {mapSelectedActivity.time}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const destination = `${mapSelectedActivity.latitude},${mapSelectedActivity.longitude}`
                            window.open(
                              `https://apis.map.qq.com/uri/v1/routeplan?type=drive&tocoord=${destination}&to=${encodeURIComponent(mapSelectedActivity.title)}&policy=0&referer=wechat-little-program`,
                              "_blank",
                              "noopener,noreferrer"
                            )
                          }}
                          className="ios-press h-9 rounded-full border border-[#0a84ff]/20 bg-[#0a84ff]/10 px-2.5 text-[11px] font-semibold text-[#0a84ff]"
                        >
                          导航
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onActivitySelect(mapSelectedActivity)
                            closeSheet()
                          }}
                          className="ios-press h-9 rounded-full bg-[linear-gradient(118deg,#0a84ff_0%,#3faeff_100%)] px-3 text-[11px] font-semibold text-white"
                        >
                          查看
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">点击图钉先预览活动，再进入详情。</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </>,
        document.body
      )}
    </>
  )
}
