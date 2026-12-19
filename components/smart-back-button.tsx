"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"

interface SmartBackButtonProps {
    fallbackHref: string
    ariaLabel: string
    className?: string
}

export function SmartBackButton({ fallbackHref, ariaLabel, className = "" }: SmartBackButtonProps) {
    const router = useRouter()

    const handleClick = () => {
        if (typeof window !== "undefined") {
            try {
                const referrer = document.referrer
                if (referrer && new URL(referrer).origin === window.location.origin) {
                    router.back()
                    return
                }
            } catch {
                // Fall through to the fixed parent route.
            }
        }

        router.replace(fallbackHref)
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            title={ariaLabel}
            aria-label={ariaLabel}
            className={`ios-press inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full p-2 hover:bg-muted ${className}`.trim()}
        >
            <ArrowLeft className="h-5 w-5" />
        </button>
    )
}