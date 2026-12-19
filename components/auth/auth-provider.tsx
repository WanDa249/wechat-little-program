"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import {
    clearAuthSession,
    loadAuthSession,
    saveAuthSession,
    signInWithAccountPassword,
    registerWithAccountPassword,
    syncSessionProfile,
    wechatDemoLogin,
    type AuthProfile,
    type AuthSession,
} from "@/lib/auth-client"

interface AuthContextValue {
    isLoading: boolean
    isAuthenticated: boolean
    profile: AuthProfile | null
    accessToken: string | null
    signInWithWechatDemo: (nickName?: string) => Promise<AuthSession>
    registerWithWechatDemo: (nickName?: string) => Promise<AuthSession>
    signInWithAccountPassword: (account: string, password: string) => Promise<{ session?: AuthSession; error?: string }>
    registerWithAccountPassword: (account: string, password: string, nickName: string) => Promise<{ session?: AuthSession; error?: string }>
    refreshProfile: () => Promise<void>
    logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [isLoading, setIsLoading] = useState(true)
    const [session, setSession] = useState<AuthSession | null>(null)

    useEffect(() => {
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
            setIsLoading(false)
            return
        }

        const existing = loadAuthSession()
        if (existing) {
            setSession(existing)
            void syncSessionProfile(existing).then((synced) => {
                setSession(synced)
            })
        }
        setIsLoading(false)
    }, [])

    const commitSession = useCallback((nextSession: AuthSession) => {
        setSession(nextSession)
        saveAuthSession(nextSession)
    }, [])

    const refreshProfile = useCallback(async () => {
        const local = loadAuthSession()
        if (!local) return
        const next = await syncSessionProfile(local)
        if (next) {
            setSession(next)
        }
    }, [])

    const signInWithWechatDemo = useCallback(async (nickName?: string) => {
        const nextSession = await wechatDemoLogin(nickName)
        commitSession(nextSession)
        return nextSession
    }, [commitSession])

    const registerWithWechatDemo = useCallback(async (nickName?: string) => {
        const nextSession = await wechatDemoLogin(nickName)
        commitSession(nextSession)
        return nextSession
    }, [commitSession])

    const handleSignInWithAccountPassword = useCallback(async (account: string, password: string) => {
        const result = await signInWithAccountPassword({ account, password })
        if (result.session) {
            commitSession(result.session)
        }
        return result
    }, [commitSession])

    const handleRegisterWithAccountPassword = useCallback(async (account: string, password: string, nickName: string) => {
        const result = await registerWithAccountPassword({ account, password, nickName })
        if (result.session) {
            commitSession(result.session)
        }
        return result
    }, [commitSession])

    const logout = useCallback(() => {
        clearAuthSession()
        setSession(null)
    }, [])

    const value = useMemo<AuthContextValue>(() => ({
        isLoading,
        isAuthenticated: Boolean(session?.accessToken),
        profile: session?.profile ?? null,
        accessToken: session?.accessToken ?? null,
        signInWithWechatDemo,
        registerWithWechatDemo,
        signInWithAccountPassword: handleSignInWithAccountPassword,
        registerWithAccountPassword: handleRegisterWithAccountPassword,
        refreshProfile,
        logout,
    }), [
        isLoading,
        session,
        signInWithWechatDemo,
        registerWithWechatDemo,
        handleSignInWithAccountPassword,
        handleRegisterWithAccountPassword,
        refreshProfile,
        logout,
    ])

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider")
    }
    return context
}
