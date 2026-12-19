"use client"

import { use, useEffect, useState, memo } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  Share2,
  Heart,
  MapPin,
  Calendar,
  Clock,
  Users,
  ChevronRight,
  MessageCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/auth/auth-provider"
import { apiClient } from "@/lib/api-client"
import type { Activity } from "@/lib/domain-types"
import { canBeFollowed, followOrganizationRemote } from "@/lib/user-governance"
import { cn } from "@/lib/utils"
import { SmartBackButton } from "@/components/smart-back-button"
import { InitialsAvatar } from "@/components/initials-avatar"

const USER_REVIEWS_STORAGE_KEY = "activityUserReviews"

interface TimelineItem {
  time: string
  content: string
}

const EstimatedDurationModule = memo(function EstimatedDurationModule({ duration }: { duration: string }) {
  return (
    <div className="flex items-start gap-3 mt-4">
      <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-primary/10">
        <Clock className="h-5 w-5 text-primary" />
      </div>
      <div>
        <p className="text-[15px] font-semibold text-foreground">预计时长</p>
        <p className="text-[13px] text-muted-foreground mt-0.5">{duration}</p>
      </div>
    </div>
  )
})

const TimelineModule = memo(function TimelineModule({ timeline }: { timeline: TimelineItem[] }) {
  return (
    <div className="ios-glass ios-surface ios-elev-1 mt-6 rounded-[1.25rem] p-5 ring-1 ring-black/[0.03]">
      <h2 className="title-sub text-[17px] text-foreground">活动流程</h2>
      <div className="mt-4 space-y-4">
        {timeline.map((item, index) => (
          <div key={`${item.time}-${index}`} className="flex gap-3">
            <div className="relative mt-1 flex flex-col items-center">
              <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0A84FF] shadow-[0_0_8px_rgba(10,132,255,0.4)]" />
              {index < timeline.length - 1 && (
                <div className="absolute top-3.5 h-[calc(100%+8px)] w-[1.5px] bg-gradient-to-b from-[#0A84FF]/20 to-transparent" />
              )}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-[14px] font-medium text-foreground">{item.time}</p>
              <p className="text-[13px] text-muted-foreground mt-0.5">{item.content}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
})

const RulesModule = memo(function RulesModule({ rules }: { rules: string[] }) {
  return (
    <div className="ios-glass ios-surface ios-elev-1 mt-6 rounded-[1.25rem] p-5 ring-1 ring-black/[0.03]">
      <h2 className="title-sub text-[17px] text-foreground">活动须知</h2>
      <ul className="mt-4 space-y-3">
        {rules.map((rule, index) => (
          <li key={`${rule}-${index}`} className="flex items-start gap-2 text-[14px] text-muted-foreground leading-relaxed">
            <span className="mt-1 flex h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/40" />
            <span>{rule}</span>
          </li>
        ))}
      </ul>
    </div>
  )
})

export default function ActivityDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { profile, refreshProfile } = useAuth()
  const { id } = use(params)
  const [scrolled, setScrolled] = useState(false)
  const [activity, setActivity] = useState<Activity | null>(null)
  const [isFavorite, setIsFavorite] = useState(false)
  const [favoriteSubmitting, setFavoriteSubmitting] = useState(false)
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false)
  const [registrationStatus, setRegistrationStatus] = useState<"not_registered" | "approved" | "pending">("not_registered")
  const [isFollowing, setIsFollowing] = useState(false)
  const [isFollowSubmitting, setIsFollowSubmitting] = useState(false)
  const [followHint, setFollowHint] = useState("")
  const [userReviews, setUserReviews] = useState<Array<{
    id: string
    userName: string
    userAvatar: string
    rating: number
    content: string
    time: string
  }>>([])

  useEffect(() => {
    let mounted = true
    apiClient.getActivity(id)
      .then((result) => {
        if (!mounted) return
        setActivity(result)
      })
      .catch(() => {
        if (!mounted) return
        setActivity(null)
      })
    return () => {
      mounted = false
    }
  }, [id])

  useEffect(() => {
    const container = document.getElementById("main-scroll-container")
    if (!container) return

    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(container.scrollTop > 200)
          ticking = false
        })
        ticking = true
      }
    }

    container.addEventListener("scroll", handleScroll, { passive: true })
    return () => container.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    if (!activity) {
      setIsFollowing(false)
      return
    }
    const followed = profile?.followingOrganizations?.includes(activity.organization.id) || false
    setIsFollowing(followed)
  }, [activity, profile?.followingOrganizations])

  useEffect(() => {
    if (!activity || typeof window === "undefined") {
      setUserReviews([])
      return
    }
    try {
      const raw = window.localStorage.getItem(USER_REVIEWS_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      if (!Array.isArray(parsed)) {
        setUserReviews([])
        return
      }
      const localReviews = parsed
        .filter((item) => item && item.activityId === id)
        .map((item) => ({
          id: item.id,
          userName: item.userName,
          userAvatar: item.userAvatar,
          rating: item.rating,
          content: item.content,
          time: item.time,
        }))
      setUserReviews(localReviews)
    } catch {
      setUserReviews([])
    }
  }, [activity, id])

  useEffect(() => {
    if (!activity || !profile?.id) {
      setIsFavorite(false)
      setRegistrationStatus("not_registered")
      return
    }

    let mounted = true
    Promise.allSettled([
      apiClient.getActivityFavoriteStatus(activity.id),
      apiClient.getActivityRegistrationStatus(activity.id),
    ]).then(([favoriteResult, registrationResult]) => {
      if (!mounted) return
      if (favoriteResult.status === "fulfilled") {
        setIsFavorite(Boolean(favoriteResult.value.isFavorite))
      }
      if (registrationResult.status === "fulfilled") {
        const status = registrationResult.value.status
        if (status === "approved" || status === "pending") {
          setRegistrationStatus(status)
        } else {
          setRegistrationStatus("not_registered")
        }
      }
    })

    return () => {
      mounted = false
    }
  }, [activity, profile?.id])

  if (!activity) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">活动不存在</p>
      </div>
    )
  }

  const {
    title,
    cover,
    category,
    location,
    date,
    time,
    participants,
    maxParticipants,
    organizer,
    organization,
    tags,
    description,
    estimatedDuration,
    timeline,
    rules,
    reviews,
  } = activity

  const spotsLeft = maxParticipants - participants
  const progressPercent = (participants / maxParticipants) * 100
  const progressWidthClass =
    progressPercent >= 95 ? "w-full" :
      progressPercent >= 85 ? "w-[85%]" :
        progressPercent >= 70 ? "w-[70%]" :
          progressPercent >= 55 ? "w-[55%]" :
            progressPercent >= 40 ? "w-[40%]" :
              progressPercent >= 25 ? "w-[25%]" :
                progressPercent >= 10 ? "w-[10%]" :
                  "w-[5%]"
  const isEnded = new Date(`${date} ${time}`).getTime() < Date.now()
  const displayDuration = estimatedDuration || "约2小时"
  const displayTimeline = timeline && timeline.length > 0
    ? timeline
    : [
      { time, content: "现场签到与集合说明" },
      { time: "开始后 20 分钟", content: "破冰分组与流程介绍" },
      { time: "开始后 90 分钟", content: "核心活动环节与互动" },
      { time: "结束前 15 分钟", content: "总结反馈与合影" }
    ]
  const displayRules = rules && rules.length > 0
    ? rules
    : [
      "请按时报到，迟到超过 15 分钟需联系主办方确认是否可入场。",
      "活动期间请遵守现场秩序，服从主办方与工作人员安排。",
      "如临时无法参加，请至少提前 2 小时取消，便于名额释放。"
    ]
  const mergedReviews = [...(reviews || []), ...userReviews]
  const displayLocation = location.trim()
  const isOfficialOrganizer = organization.description.includes("官方")
  const organizerFollowable = canBeFollowed({ role: isOfficialOrganizer ? "official" : "user", level: isOfficialOrganizer ? 9 : 1 })

  return (
    <div className="page-wall-detail min-h-screen">
      {/* 头图区域 */}
      <div className="relative">
        <div className="relative aspect-[4/3] w-full overflow-hidden">
          <Image
            src={cover}
            alt={title}
            fill
            loading="eager"
            className="object-cover"
            priority
          />
        </div>

        {/* 顶部导航 */}
        <div className={cn(
          "fixed left-0 right-0 top-0 z-50 flex items-center justify-between px-4 py-3 transition-all duration-300",
          scrolled ? "ios-glass bg-white/70 shadow-sm border-b border-white/50" : "bg-transparent"
        )}>
          <SmartBackButton
            fallbackHref="/activities"
            ariaLabel="返回活动列表"
            className={cn(
              "ios-press flex h-[38px] w-[38px] items-center justify-center rounded-full transition-opacity duration-300",
              scrolled ? "bg-black/[0.04] text-foreground" : "border border-white/80 bg-white/60 text-primary backdrop-blur-md"
            )}
          />
          <div className={cn(
            "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-300",
            scrolled ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
          )}>
            <span className="font-semibold text-[15px] text-foreground mix-blend-color-burn truncate max-w-[160px] block">
              {title}
            </span>
          </div>
          <div className="flex gap-3">
            <button
              onClick={async () => {
                if (typeof window === "undefined") return
                const shareUrl = `${window.location.origin}/activities/${id}`
                try {
                  await navigator.clipboard.writeText(shareUrl)
                  setFollowHint("活动链接已复制")
                } catch {
                  setFollowHint("复制失败，请手动复制地址")
                }
              }}
              title="分享活动"
              aria-label="分享活动"
              className={cn(
                "ios-press flex h-[38px] w-[38px] items-center justify-center rounded-full transition-opacity duration-300",
                scrolled ? "bg-black/[0.04]" : "border border-white/80 bg-white/60 backdrop-blur-md"
              )}
            >
              <Share2 className={cn("h-4 w-4", scrolled ? "text-foreground" : "text-primary")} />
            </button>
            <button
              onClick={async () => {
                if (!profile?.id) {
                  setFollowHint("请先登录后再操作")
                  return
                }
                if (!activity || favoriteSubmitting) return
                setFavoriteSubmitting(true)
                try {
                  if (isFavorite) {
                    await apiClient.unfavoriteActivity(activity.id)
                    setIsFavorite(false)
                    setFollowHint("已取消收藏")
                  } else {
                    await apiClient.favoriteActivity(activity.id)
                    setIsFavorite(true)
                    setFollowHint("已加入收藏")
                  }
                } catch {
                  setFollowHint("收藏操作失败，请稍后重试")
                } finally {
                  setFavoriteSubmitting(false)
                }
              }}
              title={isFavorite ? "取消收藏" : "收藏活动"}
              aria-label={isFavorite ? "取消收藏" : "收藏活动"}
              disabled={favoriteSubmitting}
              className={cn(
                "ios-press flex h-[38px] w-[38px] items-center justify-center rounded-full transition-opacity duration-300",
                favoriteSubmitting && "opacity-70",
                scrolled ? "bg-black/[0.04]" : "border border-white/80 bg-white/60 backdrop-blur-md"
              )}
            >
              <Heart className={cn(
                "h-4 w-4 transition-colors",
                isFavorite ? "fill-[#ff3b30] text-[#ff3b30]" : (scrolled ? "text-foreground" : "text-foreground")
              )} />
            </button>
          </div>
        </div>

        {/* 标签 */}
        <div className="absolute bottom-12 left-4 z-20 flex gap-2">
          <span className="glass-panel ios-chip rounded-full border-[0.5px] border-white/60 bg-black/15 px-3 py-1.5 text-xs font-semibold tracking-wide text-white shadow-sm backdrop-blur-md">
            {category}
          </span>
        </div>
      </div>

      {/* 内容区域 */}
      <div className="relative z-20 -mt-8 rounded-t-[2.25rem] border-t border-white/60 bg-[linear-gradient(180deg,rgba(255,255,255,0.98)_0%,rgba(240,248,255,0.94)_100%)] px-5 pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_28px_-12px_rgba(0,0,0,0.18)] backdrop-blur-2xl">
        <h1 className="title-main text-foreground stagger-item [animation-delay:100ms]">{title}</h1>

        {/* 标签 */}
        <div className="mt-4 flex flex-wrap gap-2 stagger-item [animation-delay:140ms]">
          {tags.map((tag) => (
            <span
              key={tag}
              className="ios-chip rounded-full px-3.5 py-1 text-[13px] font-medium text-primary shadow-sm"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* 活动信息 */}
        <div className="mt-7 space-y-5 stagger-item [animation-delay:180ms]">
          <div className="flex items-start gap-3">
            <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-primary/10">
              <Calendar className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[15px] font-semibold text-foreground">{date}</p>
              <p className="text-[13px] text-muted-foreground mt-0.5">{time} 开始</p>
            </div>
          </div>

          <EstimatedDurationModule duration={displayDuration} />

          {displayLocation && (
            <div className="flex items-start gap-3">
              <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-primary/10">
                <MapPin className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-[15px] font-semibold text-foreground">{displayLocation}</p>
                <Link
                  href={`/activities/${id}/map`}
                  className="ios-press mt-1 flex items-center gap-1 text-[13px] font-medium text-primary active:opacity-70"
                >
                  查看地图
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3">
            <div className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-primary/10">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-semibold text-foreground">
                  {participants}/{maxParticipants} 人已报名
                </p>
                <span className={cn(
                  "text-[13px] font-medium",
                  spotsLeft <= 5 ? "text-destructive" : "text-muted-foreground"
                )}>
                  剩余 {spotsLeft} 个名额
                </span>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-black/5 ring-1 ring-black/[0.03] shadow-inner">
                <div className={cn("h-full rounded-full bg-gradient-to-r from-[#8ec8ff] to-[#0A84FF] transition-all", progressWidthClass)} />
              </div>
            </div>
          </div>
        </div>

        {/* 主办方 */}
        <div className="ios-glass ios-surface ios-elev-1 mt-7 rounded-[1.25rem] p-5 ring-1 ring-black/[0.03] stagger-item [animation-delay:220ms]">
          <p className="title-sub text-[17px] text-foreground mb-4">主办方信息</p>
          <div className="flex items-center justify-between ios-press active:opacity-75">
            <div className="flex items-center gap-3">
              <InitialsAvatar name={organizer.name} size={48} isOfficial={isOfficialOrganizer} className="text-[15px]" />
              <div>
                <p className="text-[15px] font-semibold text-foreground">{organizer.name}</p>
                <p className="text-[13px] text-muted-foreground mt-0.5">{isOfficialOrganizer ? "官方认证主办方" : "个人主办方"}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={isFollowSubmitting}
              onClick={async () => {
                if (!profile?.id) {
                  setFollowHint("请先登录后再关注")
                  return
                }

                setIsFollowSubmitting(true)

                if (isFollowing) {
                  try {
                    await followOrganizationRemote(organization.id, false)
                    await refreshProfile()
                    setIsFollowing(false)
                    setFollowHint("已取消关注")
                  } catch {
                    setFollowHint("取消关注失败，请重新登录后重试")
                  } finally {
                    setIsFollowSubmitting(false)
                  }
                  return
                }

                if (!organizerFollowable) {
                  setFollowHint("该账号需达到 Lv.3 才可被关注")
                  setIsFollowSubmitting(false)
                  return
                }

                try {
                  await followOrganizationRemote(organization.id, true)
                  await refreshProfile()
                  setIsFollowing(true)
                  setFollowHint("关注成功")
                } catch {
                  setFollowHint("关注失败，请重新登录后重试")
                } finally {
                  setIsFollowSubmitting(false)
                }
              }}
              className={cn(
                "ios-press ios-chip flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors",
                isFollowSubmitting && "opacity-70",
                isFollowing
                  ? "bg-black/[0.06] text-muted-foreground"
                  : "bg-[#0A84FF]/10 text-[#0A84FF] hover:bg-[#0A84FF]/20"
              )}
            >
              <MessageCircle className="h-[15px] w-[15px]" />
              {isFollowSubmitting ? "处理中" : (isFollowing ? "已关注" : "关注")}
            </button>
          </div>
          {followHint && <p className="mt-2 text-[12px] text-[#C4251C]">{followHint}</p>}
          <div className="mt-5 border-t border-black/[0.05] pt-4">
            <div className="flex items-center gap-3 ios-press active:opacity-75">
              <InitialsAvatar name={organization.name} size={36} isOfficial={isOfficialOrganizer} className="text-[12px]" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-foreground">{organization.name}</p>
                <p className="text-[12px] text-muted-foreground mt-0.5">资质审核方</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
            </div>
          </div>
        </div>

        {isEnded && mergedReviews.length > 0 && (
          <div id="reviews" className="glass-panel ios-surface ios-elev-1 mt-6 rounded-2xl p-4 ring-1 ring-primary/10">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-foreground">活动评价</h2>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                已结束
              </span>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">系统已向参与成员发送评价邀请，仅参与过该活动的同学可提交评价。</p>
            <div className="space-y-3">
              {mergedReviews.map((review) => (
                <div key={review.id} className="rounded-lg bg-muted/50 p-3">
                  <div className="flex items-start gap-3">
                    <InitialsAvatar name={review.userName} imageUrl={review.userAvatar} size={40} className="h-10 w-10 rounded-full" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-foreground">{review.userName}</p>
                        <span className="flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: 5 }).map((_, index) => (
                            <span key={index} className={cn(index < review.rating ? "opacity-100" : "opacity-20")}>★</span>
                          ))}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{review.content}</p>
                      <p className="mt-2 text-xs text-muted-foreground">{review.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="my-8 h-[0.5px] w-full bg-black/[0.06] stagger-item [animation-delay:240ms]" />

        {/* 活动介绍 */}
        <div className="stagger-item [animation-delay:260ms]">
          <h2 className="title-sub text-[17px] text-foreground">活动详情</h2>
          <p className="mt-4 whitespace-pre-wrap text-[15px] leading-[1.65] text-muted-foreground/90">
            {description}
          </p>
        </div>

        <div className="stagger-item [animation-delay:280ms]">
          <TimelineModule timeline={displayTimeline} />
        </div>

        <div className="stagger-item [animation-delay:300ms]">
          <RulesModule rules={displayRules} />
        </div>
      </div>

      {/* 底部操作栏 */}
      <div className="fixed bottom-0 left-0 right-0 z-40 ios-glass border-t border-white/50 bg-[linear-gradient(180deg,rgba(255,255,255,0.85)_0%,rgba(240,248,255,0.75)_100%)] px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-2xl">
        <div className="mx-auto flex w-full max-w-[438px] items-center justify-between gap-5">
          <div className="flex flex-col">
            <p className="text-[12px] font-medium text-muted-foreground/80 mb-0.5">名额有限</p>
            <p className="text-[16px] font-semibold text-foreground leading-none">免费报名</p>
          </div>
          <Button
            size="lg"
            disabled={isEnded || registrationSubmitting || registrationStatus !== "not_registered"}
            onClick={async () => {
              if (!profile?.id) {
                setFollowHint("请先登录后再报名")
                return
              }
              if (!activity || registrationSubmitting || registrationStatus !== "not_registered") return
              setRegistrationSubmitting(true)
              try {
                const result = await apiClient.registerActivity(activity.id)
                if (result.status === "approved" || result.status === "pending") {
                  setRegistrationStatus(result.status)
                }
                setFollowHint(result.status === "approved" ? "报名成功" : "报名已提交，等待处理")
              } catch {
                setFollowHint("报名失败，请稍后重试")
              } finally {
                setRegistrationSubmitting(false)
              }
            }}
            className="ios-press ios-chip h-12 flex-1 rounded-[1.25rem] bg-[#0A84FF] text-[16px] font-semibold text-white shadow-[0_4px_14px_rgba(10,132,255,0.35)] hover:bg-[#0070ea] hover:shadow-[0_6px_20px_rgba(10,132,255,0.45)] disabled:bg-[#9DC8FF] disabled:shadow-none"
          >
            {isEnded
              ? "活动已结束"
              : registrationSubmitting
                ? "报名中..."
                : registrationStatus === "approved"
                  ? "已报名"
                  : registrationStatus === "pending"
                    ? "报名待确认"
                    : "立即报名"}
          </Button>
        </div>
      </div>
    </div>
  )
}
