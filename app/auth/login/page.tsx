"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckCircle2, ChevronRight, MessageCircle, Smartphone, Sparkles, Users, AtSign, Lock, Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/components/auth/auth-provider"
import { cn } from "@/lib/utils"

export default function LoginPage() {
    const router = useRouter()
    const { isAuthenticated, signInWithWechatDemo, signInWithAccountPassword } = useAuth()

    const [remember, setRemember] = useState(true)
    const [pending, setPending] = useState(false)
    const [mode, setMode] = useState<"wechat" | "account">("account")
    const [account, setAccount] = useState("")
    const [password, setPassword] = useState("")
    const [errorMessage, setErrorMessage] = useState("")
    const [showPassword, setShowPassword] = useState(false)

    useEffect(() => {
        if (isAuthenticated) {
            router.replace("/")
        }
    }, [isAuthenticated, router])

    const onWechatLogin = async () => {
        try {
            setPending(true)
            await signInWithWechatDemo()
            router.replace("/")
        } finally {
            setPending(false)
        }
    }

    const onAccountLogin = async () => {
        if (!account.trim() || !password.trim()) {
            setErrorMessage("请输入账号和密码")
            return
        }

        try {
            setPending(true)
            const result = await signInWithAccountPassword(account.trim(), password.trim())
            if (result.error) {
                setErrorMessage(result.error)
                return
            }
            router.replace("/")
        } finally {
            setPending(false)
        }
    }

    return (
        <div className="min-h-screen bg-[radial-gradient(120%_100%_at_0%_0%,rgba(10,132,255,0.22)_0%,rgba(185,167,255,0.18)_28%,rgba(255,255,255,0.7)_62%,rgba(255,255,255,0.95)_100%)] px-5 py-8 text-foreground">
            <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-center py-6">
                <div className="mb-6">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-[12px] font-semibold text-[#0A84FF] ring-1 ring-white/80 shadow-[0_10px_24px_-18px_rgba(10,132,255,0.8)] backdrop-blur-sm">
                        <Sparkles className="h-3.5 w-3.5" />
                        微信小程序登录
                    </div>
                    <h1 className="text-[36px] font-bold leading-tight tracking-tight text-foreground">欢迎回来</h1>
                    <p className="mt-2 max-w-[18rem] text-[15px] leading-6 text-muted-foreground">使用微信登录继续，昵称可随时修改。</p>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 overflow-hidden rounded-[2rem] bg-white/72 p-5 ring-1 ring-white/70 shadow-[0_28px_60px_-34px_rgba(15,23,42,0.35)] backdrop-blur-xl">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 rounded-[1.2rem] bg-white/72 px-4 py-3 ring-1 ring-black/[0.04]">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A84FF]/10 text-[#0A84FF]">
                                <Users className="h-5 w-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[14px] font-semibold text-foreground">微信授权登录</p>
                                <p className="text-[12px] text-muted-foreground">当前仅支持微信演示登录</p>
                            </div>
                        </div>

                        <div className="rounded-[1.2rem] bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(249,251,255,0.92))] p-4 ring-1 ring-black/[0.04]">
                            <div className="flex items-center justify-between text-[13px] font-medium text-muted-foreground">
                                <span>登录方式</span>
                                <div className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FF] p-1 text-[12px]">
                                    <button
                                        type="button"
                                        onClick={() => setMode("account")}
                                        className={cn("rounded-full px-2 py-0.5", mode === "account" ? "bg-white text-[#0A84FF] shadow" : "text-muted-foreground")}
                                    >
                                        账号密码
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMode("wechat")}
                                        className={cn("rounded-full px-2 py-0.5", mode === "wechat" ? "bg-white text-[#0A84FF] shadow" : "text-muted-foreground")}
                                    >
                                        微信演示
                                    </button>
                                </div>
                            </div>
                            {mode === "wechat" ? (
                                <div className="mt-3 flex h-12 items-center rounded-[1rem] bg-white px-4 text-[15px] text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] ring-1 ring-black/[0.04]">
                                    <Smartphone className="mr-2 h-4.5 w-4.5 text-[#0A84FF]" />
                                    请选择微信登录继续
                                </div>
                            ) : (
                                <div className="mt-3 space-y-3">
                                    <div className="flex h-12 items-center rounded-[1rem] bg-white px-4 ring-1 ring-black/[0.04]">
                                        <AtSign className="mr-2 h-4.5 w-4.5 text-[#0A84FF]" />
                                        <input
                                            value={account}
                                            onChange={(event) => {
                                                setErrorMessage("")
                                                setAccount(event.target.value)
                                            }}
                                            className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/50"
                                            placeholder="请输入账号"
                                        />
                                    </div>
                                    <div className="flex h-12 items-center rounded-[1rem] bg-white px-4 ring-1 ring-black/[0.04]">
                                        <Lock className="mr-2 h-4.5 w-4.5 text-[#0A84FF]" />
                                        <input
                                            value={password}
                                            onChange={(event) => {
                                                setErrorMessage("")
                                                setPassword(event.target.value)
                                            }}
                                            type={showPassword ? "text" : "password"}
                                            className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/50"
                                            placeholder="请输入密码"
                                        />
                                        <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="text-muted-foreground">
                                            {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {errorMessage && (
                            <div className="rounded-[0.9rem] bg-[#FF3B30]/10 px-3 py-2 text-[13px] text-[#C4251C]">{errorMessage}</div>
                        )}

                        <div className="flex items-center justify-between rounded-[1rem] px-1 py-1 text-[14px] text-muted-foreground">
                            <button
                                type="button"
                                onClick={() => setRemember((prev) => !prev)}
                                className="flex items-center gap-2"
                            >
                                <span
                                    className={cn(
                                        "flex h-5 w-5 items-center justify-center rounded-full border",
                                        remember ? "border-[#0A84FF] bg-[#0A84FF]" : "border-black/15 bg-white"
                                    )}
                                >
                                    {remember && <CheckCircle2 className="h-4 w-4 text-white" />}
                                </span>
                                记住登录状态
                            </button>
                            <span className="text-[#0A84FF]">忘记账号</span>
                        </div>

                        <button
                            type="button"
                            onClick={mode === "wechat" ? onWechatLogin : onAccountLogin}
                            disabled={pending}
                            className="ios-press flex h-14 w-full items-center justify-center gap-2 rounded-[1.15rem] bg-[linear-gradient(135deg,#0A84FF_0%,#52A8FF_56%,#36D1DC_100%)] text-[16px] font-semibold text-white shadow-[0_16px_30px_-18px_rgba(10,132,255,0.85)] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {pending ? "登录中..." : mode === "wechat" ? "微信一键登录" : "账号密码登录"}
                            {!pending && <ChevronRight className="h-4.5 w-4.5" />}
                        </button>

                        <div className="flex items-center gap-3 px-2 text-[12px] text-muted-foreground">
                            <div className="h-px flex-1 bg-black/[0.08]" />
                            <span>或者</span>
                            <div className="h-px flex-1 bg-black/[0.08]" />
                        </div>

                        <Link
                            href="/auth/register"
                            className="ios-press flex h-12 w-full items-center justify-center rounded-[1.05rem] bg-white/80 text-[15px] font-semibold text-foreground ring-1 ring-black/[0.04] transition-colors hover:bg-white"
                        >
                            创建新账号
                        </Link>
                    </div>

                    <div className="mt-5 flex items-center justify-center gap-1.5 rounded-[1rem] bg-black/[0.03] px-4 py-3 text-[12px] text-muted-foreground">
                        <MessageCircle className="h-4 w-4 text-[#0A84FF]" />
                        需要帮助请联系客服
                    </div>
                </div>
            </div>
        </div>
    )
}
