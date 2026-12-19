"use client"

import type { ReactNode } from "react"
import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { useRouter } from "next/navigation"
import { BottomNav } from "./bottom-nav"
import { useAuth } from "@/components/auth/auth-provider"

function getPageThemeClass(pathname: string) {
  if (pathname.startsWith("/messages")) return "page-wall-messages"
  if (pathname.startsWith("/publish")) return "page-wall-publish"
  if (pathname.startsWith("/profile")) return "page-wall-profile"
  if (pathname.startsWith("/search")) return "page-wall-search"
  if (pathname.startsWith("/calendar")) return "page-wall-calendar"
  if (pathname.startsWith("/activities")) return "page-wall-detail"
  return "page-wall-home"
}

interface AppShellProps {
  children: ReactNode
  hideNav?: boolean
}

export function AppShell({ children, hideNav = false }: AppShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { isLoading, isAuthenticated } = useAuth()
  const pageThemeClass = getPageThemeClass(pathname)

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated && !pathname.startsWith("/auth")) {
      router.replace("/auth/login")
    }
  }, [isLoading, isAuthenticated, pathname, router])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(120%_80%_at_0%_0%,#2B2B2B_0%,#111_55%,#090909_100%)]" />
    )
  }

  if (!isAuthenticated && !pathname.startsWith("/auth")) {
    return (
      <div className="min-h-screen bg-[radial-gradient(120%_80%_at_0%_0%,#2B2B2B_0%,#111_55%,#090909_100%)]" />
    )
  }

  return (
    <div className="min-h-screen px-0 py-0 sm:px-4 sm:py-4">
      <div className="mx-auto flex min-h-screen items-center justify-center">
        <div className="v2-frame relative flex h-screen w-full max-w-[438px] flex-col overflow-hidden shadow-none sm:h-auto sm:max-h-screen sm:aspect-[9/16] sm:rounded-[2.2rem] sm:shadow-[0_34px_74px_-40px_rgba(15,23,42,0.48)]">
          <main id="main-scroll-container" className={`relative flex-1 overflow-y-auto overflow-x-hidden ${pageThemeClass} ${hideNav || pathname === "/profile" ? "" : "pb-28 sm:pb-24"}`}>
            <div className="route-transition-layer app-shell-page min-h-full">
              <div key={pathname} className="route-stage route-stage-enter relative">
                {children}
              </div>
            </div>
          </main>
          {!hideNav && <BottomNav />}
        </div>
      </div>
    </div>
  )
}
