"use client"

import { useEffect, useState } from "react"
import { Building2 } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/components/auth/auth-provider"
import { InitialsAvatar } from "@/components/initials-avatar"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"
import type { Organization } from "@/lib/domain-types"
import { cn } from "@/lib/utils"

export default function ProfileFollowingPage() {
    const { profile, refreshProfile } = useAuth()
    const [organizations, setOrganizations] = useState<Organization[]>([])
    const [scrolled, setScrolled] = useState(false)
    const [submittingOrgId, setSubmittingOrgId] = useState<string | null>(null)

    useEffect(() => {
        let mounted = true
        apiClient.getOrganizations()
            .then((list) => {
                if (!mounted) return
                setOrganizations(list)
            })
            .catch(() => {
                if (!mounted) return
                setOrganizations([])
            })
        return () => {
            mounted = false
        }
    }, [])

    useEffect(() => {
        const container = document.getElementById("main-scroll-container")
        if (!container) return
        const onScroll = () => setScrolled(container.scrollTop > 10)
        container.addEventListener("scroll", onScroll, { passive: true })
        return () => container.removeEventListener("scroll", onScroll)
    }, [])

    const followingIds = profile?.followingOrganizations ?? []
    const followingOrganizations = organizations.filter((org) => followingIds.includes(org.id))

    return (
        <AppShell>
            <div
                className={cn(
                    "ios-glass sticky top-0 z-40 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    scrolled ? "border-b border-white/70 bg-white/75" : "bg-transparent"
                )}
            >
                <div className="stagger-item [animation-delay:40ms] flex min-h-[46px] items-center gap-2">
                    <SmartBackButton fallbackHref="/profile" ariaLabel="返回我的页面" />
                    <h1 className="title-sub text-foreground">我的关注</h1>
                </div>
            </div>

            <div className="content-rhythm space-y-3.5 px-4 py-4">
                {followingOrganizations.map((org, index) => (
                    <div
                        key={org.id}
                        className={cn(
                            "ios-glass ios-surface ios-elev-1 ios-press stagger-item flex items-center gap-3.5 rounded-[1.25rem] bg-white/65 p-3.5 ring-1 ring-black/[0.03]",
                            `[animation-delay:${80 + Math.min(index * 40, 240)}ms]`
                        )}
                    >
                        <InitialsAvatar name={org.name} size={48} isOfficial className="h-12 w-12 text-[13px]" />
                        <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-semibold text-foreground">{org.name}</p>
                            <p className="line-clamp-1 text-[12px] text-muted-foreground">{org.description}</p>
                        </div>
                        <button
                            onClick={async () => {
                                if (submittingOrgId) return
                                setSubmittingOrgId(org.id)
                                try {
                                    await apiClient.unfollowOrganization(org.id)
                                    await refreshProfile()
                                } catch {
                                    // Keep UI quiet and stable on failure.
                                } finally {
                                    setSubmittingOrgId(null)
                                }
                            }}
                            disabled={submittingOrgId === org.id}
                            className="ios-press rounded-full bg-black/[0.05] px-3 py-1.5 text-[12px] text-muted-foreground disabled:opacity-60"
                        >
                            {submittingOrgId === org.id ? "处理中..." : "取消关注"}
                        </button>
                    </div>
                ))}

                {followingOrganizations.length === 0 && (
                    <div className="ios-glass ios-surface ios-elev-1 rounded-[1.25rem] bg-white/65 py-12 text-center text-[14px] text-muted-foreground ring-1 ring-black/[0.03]">暂无关注账号</div>
                )}

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:280ms] rounded-[1.25rem] bg-white/65 p-4 text-[12px] text-muted-foreground ring-1 ring-black/[0.03]">
                    <p className="flex items-center gap-2"><Building2 className="h-4 w-4 text-primary" />关注账号的新活动会优先展示。</p>
                </div>
            </div>
        </AppShell>
    )
}


