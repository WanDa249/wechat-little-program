"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  CalendarPlus,
  FileText,
  ChevronRight,
  Sparkles
} from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { apiClient } from "@/lib/api-client"

const publishTypes = [
  {
    id: "activity",
    title: "发布活动",
    description: "创建线上或线下活动，提交组织审核后发布",
    icon: CalendarPlus,
    href: "/publish/activity",
    color: "bg-primary/10 text-primary",
    iconBg: "bg-[linear-gradient(145deg,#43A8FF_0%,#7E86FF_100%)]"
  },
  {
    id: "post",
    title: "发布图文",
    description: "分享活动回顾、心得体会或精彩瞬间",
    icon: FileText,
    href: "/publish/post",
    color: "bg-amber-100 text-amber-600",
    iconBg: "bg-[linear-gradient(145deg,#55B2FF_0%,#8A79FF_100%)]"
  }
]

export default function PublishPage() {
  const typeDelayClasses = ["[animation-delay:0ms]", "[animation-delay:70ms]"]
  const [draftStats, setDraftStats] = useState({
    drafts: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  })

  useEffect(() => {
    let mounted = true
    Promise.all([apiClient.getPublishHistory(), apiClient.getPublishDrafts()])
      .then(([publishes, drafts]) => {
        if (!mounted) return
        const pending = publishes.filter((item) => item.status === "pending").length
        const approved = publishes.filter((item) => item.status === "approved").length
        const rejected = publishes.filter((item) => item.status === "rejected").length
        setDraftStats({
          drafts: drafts.length,
          pending,
          approved,
          rejected,
        })
      })
      .catch(() => {
        if (!mounted) return
        setDraftStats({ drafts: 0, pending: 0, approved: 0, rejected: 0 })
      })

    return () => {
      mounted = false
    }
  }, [])

  return (
    <AppShell>
      <div className="page-wall-publish min-h-full px-5 pb-6 pt-8 sm:pt-10">
        {/* 页面标题 */}
        <div className="stagger-item [animation-delay:60ms]">
          <h1 className="title-main text-foreground">发布内容</h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground/90">
            想分享什么新鲜事？
          </p>
        </div>

        {/* 发布类型卡片 */}
        <div className="mt-8 space-y-4">
          {publishTypes.map((type, index) => {
            const Icon = type.icon
            return (
              <Link
                key={type.id}
                href={type.href}
                className={`ios-glass ios-surface ios-elev-1 ios-press stagger-item ${typeDelayClasses[index] ?? ""} flex items-center gap-4 rounded-[1.5rem] p-4 ring-1 ring-black/[0.03] transition-all`}
              >
                <div className={`flex h-[52px] w-[52px] items-center justify-center rounded-[1.1rem] shadow-[0_12px_24px_-10px_rgba(64,97,232,0.45)] ${type.iconBg}`}>
                  <Icon className="h-6 w-6 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]" />
                </div>
                <div className="flex-1">
                  <h3 className="text-[17px] font-semibold text-foreground">{type.title}</h3>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {type.description}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/60" />
              </Link>
            )
          })}
        </div>

        {/* 我的发布记录 */}
        <div className="mt-10">
          <div className="flex items-center justify-between px-1">
            <h2 className="title-sub text-[17px] text-foreground stagger-item [animation-delay:120ms]">发布记录</h2>
            <Link
              href="/publish/history"
              className="ios-press flex items-center gap-1.5 text-[13px] font-medium text-primary active:opacity-70 stagger-item [animation-delay:140ms]"
            >
              查看全部
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-3">
            <Link
              href="/publish/history?status=draft"
              className="ios-glass ios-surface ios-elev-1 ios-press stagger-item [animation-delay:160ms] flex flex-col items-center justify-center rounded-[1.125rem] bg-white/60 p-3.5 ring-1 ring-black/[0.02]"
            >
              <span className="text-[20px] font-bold text-foreground font-num">{draftStats.drafts}</span>
              <span className="mt-1.5 text-[11px] font-medium text-muted-foreground">草稿箱</span>
            </Link>
            <Link
              href="/publish/history?status=pending"
              className="ios-glass ios-surface ios-elev-1 ios-press stagger-item [animation-delay:200ms] flex flex-col items-center justify-center rounded-[1.125rem] bg-white/60 p-3.5 ring-1 ring-black/[0.02]"
            >
              <span className="text-[20px] font-bold text-[#0A84FF] font-num">{draftStats.pending}</span>
              <span className="mt-1.5 text-[11px] font-medium text-muted-foreground">审核中</span>
            </Link>
            <Link
              href="/publish/history?status=approved"
              className="ios-glass ios-surface ios-elev-1 ios-press stagger-item [animation-delay:240ms] flex flex-col items-center justify-center rounded-[1.125rem] bg-white/60 p-3.5 ring-1 ring-black/[0.02]"
            >
              <span className="text-[20px] font-bold text-[#34C759] font-num">{draftStats.approved}</span>
              <span className="mt-1.5 text-[11px] font-medium text-muted-foreground">已通过</span>
            </Link>
            <Link
              href="/publish/history?status=rejected"
              className="ios-glass ios-surface ios-elev-1 ios-press stagger-item [animation-delay:280ms] flex flex-col items-center justify-center rounded-[1.125rem] bg-white/60 p-3.5 ring-1 ring-black/[0.02]"
            >
              <span className="text-[20px] font-bold text-[#FF3B30] font-num">{draftStats.rejected}</span>
              <span className="mt-1.5 text-[11px] font-medium text-muted-foreground">已驳回</span>
            </Link>
          </div>
        </div>

        {/* 发布提示 */}
        <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:320ms] mt-8 rounded-[1.25rem] bg-[#0A84FF]/[0.03] p-4 ring-1 ring-[#0A84FF]/10">
          <div className="flex items-start gap-3">
            <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#0A84FF]/10">
              <Sparkles className="h-5 w-5 text-[#0A84FF]" />
            </div>
            <div className="flex-1">
              <h3 className="text-[15px] font-semibold text-foreground">发布优质内容获取更多曝光</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground/90">
                信息完整、封面清晰的活动会有更高几率被系统推荐哟！
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
