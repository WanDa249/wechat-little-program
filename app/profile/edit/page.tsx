"use client"

import { useEffect, useState } from "react"
import { Camera } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { useAuth } from "@/components/auth/auth-provider"
import { InitialsAvatar } from "@/components/initials-avatar"
import { submitProfileChangeRequest } from "@/lib/user-governance"
import { submitProfileChangeRequestRemote } from "@/lib/user-governance"
import { cn } from "@/lib/utils"

export default function ProfileEditPage() {
    const { profile, refreshProfile } = useAuth()
    const [name, setName] = useState(profile?.name || "校园用户")
    const [bio, setBio] = useState(profile?.bio || "热爱校园活动，喜欢记录每一次相遇。")
    const [tagline, setTagline] = useState(profile?.tagline || "户外｜摄影｜社交")
    const [avatar, setAvatar] = useState(profile?.avatar || "")
    const [hint, setHint] = useState("")
    const [scrolled, setScrolled] = useState(false)

    const isOfficial = profile?.role === "official"

    useEffect(() => {
        if (!profile) return
        setName(profile.name)
        setBio(profile.bio || "")
        setTagline(profile.tagline || "")
        setAvatar(profile.avatar || "")
    }, [profile])

    useEffect(() => {
        const container = document.getElementById("main-scroll-container")
        if (!container) return
        const onScroll = () => setScrolled(container.scrollTop > 10)
        container.addEventListener("scroll", onScroll, { passive: true })
        return () => container.removeEventListener("scroll", onScroll)
    }, [])

    return (
        <AppShell>
            <div
                className={cn(
                    "ios-glass sticky top-0 z-40 mb-2 px-4 py-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    scrolled ? "border-b border-white/70 bg-white/75" : "bg-transparent"
                )}
            >
                <div className="stagger-item [animation-delay:40ms] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <SmartBackButton fallbackHref="/profile" ariaLabel="返回我的页面" />
                        <h1 className="title-sub text-foreground">个人资料</h1>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">已自动保存</span>
                </div>
            </div>

            <div className="content-rhythm space-y-2.5 px-4 pb-3 pt-1.5">
                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:80ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-3 ring-1 ring-black/[0.03]">
                    <div className="flex items-center gap-3">
                        <button
                            title="更换头像"
                            aria-label="更换头像"
                            onClick={() => {
                                if (typeof window === "undefined") return
                                const value = window.prompt("请输入新的头像 URL", avatar)
                                if (!value) return
                                const next = value.trim()
                                if (!next) return
                                setAvatar(next)
                            }}
                            className="ios-press relative shrink-0"
                        >
                            <InitialsAvatar
                                name={name || "校园用户"}
                                imageUrl={avatar}
                                isOfficial={isOfficial}
                                size={64}
                                className="h-16 w-16"
                            />
                            <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-[linear-gradient(130deg,#0A84FF_0%,#6A8EFF_100%)] text-white">
                                <Camera className="h-4 w-4" />
                            </span>
                        </button>
                        <div className="flex-1">
                            <p className="text-sm font-semibold text-foreground">头像</p>
                            <p className="text-xs text-muted-foreground">填写头像链接可更换头像</p>
                            <input
                                placeholder="请输入头像 URL"
                                value={avatar}
                                onChange={(event) => setAvatar(event.target.value)}
                                className="mt-1.5 w-full rounded-lg bg-white/70 px-2.5 py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground/70"
                            />
                        </div>
                    </div>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:120ms] overflow-hidden rounded-[1.25rem] border border-white/70 bg-white/65 ring-1 ring-black/[0.03]">
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <span className="w-16 shrink-0 text-sm text-muted-foreground">昵称</span>
                        <input
                            placeholder="请输入昵称"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
                        />
                    </div>
                    <div className="border-t border-white/65" />
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <span className="w-16 shrink-0 text-sm text-muted-foreground">标签</span>
                        <input
                            placeholder="例如：摄影"
                            value={tagline}
                            onChange={(event) => setTagline(event.target.value)}
                            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
                        />
                    </div>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 stagger-item [animation-delay:160ms] rounded-[1.25rem] border border-white/70 bg-white/65 p-3 ring-1 ring-black/[0.03]">
                    <label className="mb-1.5 block text-sm font-medium text-foreground">个人简介</label>
                    <textarea
                        placeholder="请输入个人简介"
                        value={bio}
                        onChange={(event) => setBio(event.target.value)}
                        className="h-20 w-full resize-none rounded-xl bg-white/62 px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
                    />
                </div>

                {hint && (
                    <div className="ios-glass ios-surface ios-elev-1 rounded-[1rem] border border-white/70 bg-white/70 px-3 py-2 text-xs text-muted-foreground ring-1 ring-black/[0.03]">
                        {hint}
                    </div>
                )}

                <button
                    onClick={async () => {
                        if (!profile?.id) {
                            setHint("当前未登录，无法保存")
                            return
                        }

                        try {
                            const remoteResult = await submitProfileChangeRequestRemote({
                                newName: name.trim() || profile.name,
                                newAvatar: avatar.trim(),
                                newBio: bio.trim(),
                                newTagline: tagline.trim(),
                            })

                            const status = (remoteResult as { status?: string }).status
                            if (status === "pending") {
                                setHint("官方账号资料修改已提交，需管理员审核通过后生效。")
                            } else {
                                await refreshProfile()
                                setHint("资料已更新；管理员后台已收到变更提示。")
                            }
                        } catch {
                            const result = submitProfileChangeRequest({
                                userId: profile.id,
                                role: profile.role,
                                oldName: profile.name,
                                newName: name.trim() || profile.name,
                                oldAvatar: profile.avatar || "",
                                newAvatar: avatar.trim(),
                                oldBio: profile.bio || "",
                                newBio: bio.trim(),
                                oldTagline: profile.tagline || "",
                                newTagline: tagline.trim(),
                            })

                            if (!result.ok) {
                                setHint(result.error)
                                return
                            }

                            if (result.mode === "pending") {
                                setHint("官方账号资料修改已提交，需管理员审核通过后生效。")
                            } else {
                                await refreshProfile()
                                setHint("资料已更新；管理员后台已收到变更提示。")
                            }
                        }
                    }}
                    className="ios-press ios-vivid-pill stagger-item [animation-delay:200ms] w-full rounded-2xl py-2.5 text-sm font-semibold text-primary-foreground"
                >
                    保存资料
                </button>
            </div>
        </AppShell>
    )
}


