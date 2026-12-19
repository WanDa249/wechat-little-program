import { cn } from "@/lib/utils"

function getInitials(name: string) {
    const compactName = name.replace(/\s+/g, "").trim()
    if (!compactName) return "账号"

    const normalized = compactName.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "")
    const source = normalized || compactName

    const chineseOnly = source.replace(/[^\u4e00-\u9fa5]/g, "")
    if (chineseOnly.length >= 2) {
        // 中文组织名优先取末尾两字，更符合“华中大美育 -> 美育”这类简称习惯
        return chineseOnly.slice(-2)
    }

    if (source.length >= 2) {
        return source.slice(0, 2).toUpperCase()
    }

    return `${source}${source}`.slice(0, 2).toUpperCase()
}

interface InitialsAvatarProps {
    name: string
    imageUrl?: string
    size?: number
    className?: string
    isOfficial?: boolean
}

export function InitialsAvatar({ name, imageUrl, size = 48, className, isOfficial = false }: InitialsAvatarProps) {
    const sizeClass = size >= 44 ? "h-12 w-12" : size >= 32 ? "h-9 w-9" : "h-4 w-4"
    const textClass = size >= 44 ? "text-[15px]" : size >= 32 ? "text-[12px]" : "text-[7px]"
    const normalizedImageUrl = imageUrl?.trim()
    const hasImage = Boolean(normalizedImageUrl)

    return (
        <div className="relative inline-flex">
            <div
                aria-label={name}
                title={name}
                className={cn(
                    "flex shrink-0 items-center justify-center rounded-full border border-white/70 bg-[linear-gradient(135deg,rgba(10,132,255,0.18),rgba(52,199,89,0.16))] font-semibold text-foreground/80 shadow-sm",
                    sizeClass,
                    textClass,
                    className
                )}
            >
                {hasImage ? (
                    <img
                        src={normalizedImageUrl}
                        alt={name}
                        className="h-full w-full rounded-full object-cover"
                    />
                ) : (
                    <span className="leading-none">{getInitials(name)}</span>
                )}
            </div>

            {isOfficial && (
                <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD84D] px-1 text-[10px] font-black text-[#5A4100] ring-2 ring-white shadow-sm">
                    V
                </span>
            )}
        </div>
    )
}