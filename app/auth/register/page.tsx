"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight, MessageCircle, Sparkles, UserRound, Check, AtSign, Lock, Eye, EyeOff } from "lucide-react"
import { useAuth } from "@/components/auth/auth-provider"
import { cn } from "@/lib/utils"

export default function RegisterPage() {
    const router = useRouter()
    const { isAuthenticated, registerWithWechatDemo, registerWithAccountPassword } = useAuth()

    const [step, setStep] = useState<1 | 2>(1)
    const [nickName, setNickName] = useState("")
    const [account, setAccount] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [agree, setAgree] = useState(true)
    const [pending, setPending] = useState(false)
    const [mode, setMode] = useState<"wechat" | "account">("account")
    const [errorMessage, setErrorMessage] = useState("")

    const maskedPhone = "请使用微信授权创建账号"

    useEffect(() => {
        if (isAuthenticated) {
            router.replace("/")
        }
    }, [isAuthenticated, router])

    const onContinue = () => {
        setStep(2)
    }

    const onCreate = async () => {
        if (!agree) return

        if (mode === "account") {
            if (!account.trim()) {
                setErrorMessage("请输入账号")
                return
            }
            if (!nickName.trim()) {
                setErrorMessage("请输入昵称")
                return
            }
            if (password.trim().length < 6) {
                setErrorMessage("密码至少 6 位")
                return
            }
            if (password !== confirmPassword) {
                setErrorMessage("两次输入的密码不一致")
                return
            }
        }

        try {
            setPending(true)

            if (mode === "account") {
                const result = await registerWithAccountPassword(account.trim(), password.trim(), nickName.trim())
                if (result.error) {
                    setErrorMessage(result.error)
                    return
                }
            } else {
                await registerWithWechatDemo(nickName.trim() || undefined)
            }

            router.replace("/")
        } finally {
            setPending(false)
        }
    }

    return (
        <div className="min-h-screen bg-[radial-gradient(120%_100%_at_0%_0%,rgba(10,132,255,0.18)_0%,rgba(185,167,255,0.16)_30%,rgba(255,255,255,0.72)_66%,rgba(255,255,255,0.96)_100%)] px-5 py-8 text-foreground">
            <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-center py-6">
                <div className="mb-6">
                    <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-[12px] font-semibold text-[#0A84FF] ring-1 ring-white/80 shadow-[0_10px_24px_-18px_rgba(10,132,255,0.8)] backdrop-blur-sm">
                        <Sparkles className="h-3.5 w-3.5" />
                        微信授权注册
                    </div>
                    <h1 className="text-[36px] font-bold leading-tight tracking-tight text-foreground">创建新账号</h1>
                    <p className="mt-2 max-w-[18rem] text-[15px] leading-6 text-muted-foreground">昵称可随意填写，完成后会自动登录。</p>
                </div>

                <div className="ios-glass ios-surface ios-elev-1 overflow-hidden rounded-[2rem] bg-white/72 p-5 ring-1 ring-white/70 shadow-[0_28px_60px_-34px_rgba(15,23,42,0.35)] backdrop-blur-xl">
                    <div className="space-y-4">
                        <div className="rounded-[1.2rem] bg-white/72 px-4 py-3 ring-1 ring-black/[0.04]">
                            <div className="flex items-center justify-between text-[13px] font-medium text-muted-foreground">
                                <span>注册方式</span>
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
                            <div className="mt-3 flex h-12 items-center rounded-[1rem] bg-white px-4 text-[15px] text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] ring-1 ring-black/[0.04]">
                                <Sparkles className="mr-2 h-4.5 w-4.5 text-[#0A84FF]" />
                                {mode === "wechat" ? maskedPhone : "自定义账号、昵称和密码"}
                            </div>
                        </div>

                        {step === 1 ? (
                            <button
                                type="button"
                                onClick={onContinue}
                                className="ios-press flex h-14 w-full items-center justify-center rounded-[1.15rem] bg-[linear-gradient(135deg,#0A84FF_0%,#52A8FF_56%,#36D1DC_100%)] text-[16px] font-semibold text-white shadow-[0_16px_30px_-18px_rgba(10,132,255,0.85)] transition-all hover:brightness-105"
                            >
                                继续
                                <ChevronRight className="ml-2 h-6 w-6" />
                            </button>
                        ) : (
                            <div className="space-y-4 border-t border-black/[0.05] pt-4">
                                <div>
                                    {mode === "account" && (
                                        <>
                                            <label className="mb-2 block text-[14px] font-semibold text-foreground">账号</label>
                                            <div className="mb-3 flex h-12 items-center rounded-[1rem] bg-white px-4 ring-1 ring-black/[0.05]">
                                                <AtSign className="mr-2 h-5 w-5 text-[#0A84FF]" />
                                                <input
                                                    value={account}
                                                    onChange={(e) => {
                                                        setErrorMessage("")
                                                        setAccount(e.target.value)
                                                    }}
                                                    className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/50"
                                                    placeholder="请输入登录账号"
                                                />
                                            </div>
                                        </>
                                    )}

                                    <label className="mb-2 block text-[14px] font-semibold text-foreground">昵称</label>
                                    <div className="flex h-12 items-center rounded-[1rem] bg-white px-4 ring-1 ring-black/[0.05]">
                                        <UserRound className="mr-2 h-5 w-5 text-[#0A84FF]" />
                                        <input
                                            value={nickName}
                                            onChange={(e) => {
                                                setErrorMessage("")
                                                setNickName(e.target.value)
                                            }}
                                            className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/50"
                                            placeholder="请输入昵称"
                                        />
                                    </div>
                                </div>

                                {mode === "account" && (
                                    <>
                                        <div>
                                            <label className="mb-2 block text-[14px] font-semibold text-foreground">密码</label>
                                            <div className="flex h-12 items-center rounded-[1rem] bg-white px-4 ring-1 ring-black/[0.05]">
                                                <Lock className="mr-2 h-5 w-5 text-[#0A84FF]" />
                                                <input
                                                    value={password}
                                                    onChange={(e) => {
                                                        setErrorMessage("")
                                                        setPassword(e.target.value)
                                                    }}
                                                    type={showPassword ? "text" : "password"}
                                                    className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/50"
                                                    placeholder="至少 6 位"
                                                />
                                                <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="text-muted-foreground">
                                                    {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-[14px] font-semibold text-foreground">确认密码</label>
                                            <div className="flex h-12 items-center rounded-[1rem] bg-white px-4 ring-1 ring-black/[0.05]">
                                                <Lock className="mr-2 h-5 w-5 text-[#0A84FF]" />
                                                <input
                                                    value={confirmPassword}
                                                    onChange={(e) => {
                                                        setErrorMessage("")
                                                        setConfirmPassword(e.target.value)
                                                    }}
                                                    type={showPassword ? "text" : "password"}
                                                    className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/50"
                                                    placeholder="再次输入密码"
                                                />
                                            </div>
                                        </div>
                                    </>
                                )}

                                {errorMessage && (
                                    <div className="rounded-[0.9rem] bg-[#FF3B30]/10 px-3 py-2 text-[13px] text-[#C4251C]">{errorMessage}</div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setAgree((prev) => !prev)}
                                    className="flex items-center gap-2 text-[14px] text-muted-foreground"
                                >
                                    <span className={cn("flex h-5 w-5 items-center justify-center rounded-md border", agree ? "border-[#0A84FF] bg-[#0A84FF]" : "border-black/15 bg-white")}>
                                        {agree && <Check className="h-4 w-4 text-white" />}
                                    </span>
                                    我同意服务条款和隐私政策
                                </button>

                                <button
                                    type="button"
                                    onClick={onCreate}
                                    disabled={!agree || pending}
                                    className="ios-press flex h-14 w-full items-center justify-center rounded-[1.15rem] bg-[linear-gradient(135deg,#0A84FF_0%,#52A8FF_56%,#36D1DC_100%)] text-[16px] font-semibold text-white shadow-[0_16px_30px_-18px_rgba(10,132,255,0.85)] transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {pending ? "创建中..." : mode === "account" ? "创建账号并登录" : "微信授权创建并登录"}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-6 flex items-center gap-3 px-1 text-[12px] text-muted-foreground">
                    <div className="h-px flex-1 bg-black/[0.08]" />
                    <span>或者</span>
                    <div className="h-px flex-1 bg-black/[0.08]" />
                </div>

                <Link
                    href="/auth/login"
                    className="ios-press mt-5 flex h-12 w-full items-center justify-center rounded-[1.05rem] bg-white/80 text-[15px] font-semibold text-foreground ring-1 ring-black/[0.04] transition-colors hover:bg-white"
                >
                    返回登录
                </Link>

                <div className="mt-6 flex items-center justify-center gap-1.5 rounded-[1rem] bg-black/[0.03] px-4 py-3 text-[12px] text-muted-foreground">
                    <MessageCircle className="h-4 w-4 text-[#0A84FF]" />
                    需要帮助请联系客服
                </div>
            </div>
        </div>
    )
}
