export type UserRole = "user" | "official"

export interface AuthProfile {
    id: string
    account?: string
    name: string
    avatar: string
    role: UserRole
    points: number
    level: number
    followers: number
    following: number
    followingOrganizations: string[]
    bio?: string
    tagline?: string
}

export interface AuthSession {
    accessToken: string
    refreshToken: string
    profile: AuthProfile
}

const AUTH_STORAGE_KEY = "wechat-demo-auth-session"
const GENERATED_NAME_STORAGE_KEY = "wechat-demo-generated-names"

const NAME_ADJECTIVES = [
    "亮闪闪的",
    "会发光的",
    "慢悠悠的",
    "热乎乎的",
    "软绵绵的",
    "元气满满的",
    "蹦跳着的",
    "暖洋洋的",
    "清透的",
    "轻快的",
    "好奇的",
    "勇敢的",
    "机灵的",
    "甜甜的",
    "安静的",
    "灵巧的",
    "幸运的",
    "晴朗的",
    "认真发呆的",
    "爱笑的",
]

const NAME_NOUNS = [
    "向日葵",
    "小海豚",
    "晚风",
    "青柠",
    "云朵",
    "小松果",
    "流星",
    "橘子汽水",
    "小木船",
    "薄荷糖",
    "星星",
    "猫尾草",
    "小雪糕",
    "蓝莓",
    "小鲸鱼",
    "极光",
    "小麻雀",
    "小月亮",
    "海盐",
    "风铃",
]

function getApiBase() {
    return process.env.NEXT_PUBLIC_API_BASE || "/api"
}

function levelFromPoints(points: number) {
    if (points < 300) return 1
    if (points < 900) return 2
    if (points < 2000) return 3
    if (points < 3600) return 4
    if (points < 5600) return 5
    return 6
}

function normalizeRole(input?: string): UserRole {
    if (!input) return "user"
    if (input === "org_admin" || input === "super_admin" || input === "reviewer" || input === "official") {
        return "official"
    }
    return "user"
}

function unwrapApiResponse<T>(payload: unknown): T {
    if (payload && typeof payload === "object" && "data" in payload) {
        return (payload as { data: T }).data
    }
    return payload as T
}

function normalizeProfile(profile: Partial<AuthProfile> | undefined, fallback: AuthProfile): AuthProfile {
    const points = profile?.points ?? fallback.points
    return {
        ...fallback,
        ...profile,
        id: profile?.id || fallback.id,
        role: normalizeRole((profile?.role as string | undefined) || fallback.role),
        points,
        level: profile?.level ?? levelFromPoints(points),
        followers: profile?.followers ?? fallback.followers,
        following: profile?.following ?? fallback.following,
        followingOrganizations: profile?.followingOrganizations ?? fallback.followingOrganizations,
        bio: profile?.bio ?? fallback.bio,
        tagline: profile?.tagline ?? fallback.tagline,
    }
}

function getUsedGeneratedNames() {
    if (typeof window === "undefined") {
        return new Set<string>()
    }

    try {
        const raw = window.localStorage.getItem(GENERATED_NAME_STORAGE_KEY)
        if (!raw) return new Set<string>()
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return new Set<string>()
        return new Set<string>(parsed.filter((item) => typeof item === "string"))
    } catch {
        return new Set<string>()
    }
}

function persistUsedGeneratedNames(usedNames: Set<string>) {
    if (typeof window === "undefined") {
        return
    }
    window.localStorage.setItem(GENERATED_NAME_STORAGE_KEY, JSON.stringify(Array.from(usedNames)))
}

function generateDefaultDisplayName() {
    const usedNames = getUsedGeneratedNames()
    const maxAttempts = 24

    for (let i = 0; i < maxAttempts; i += 1) {
        const adjective = NAME_ADJECTIVES[Math.floor(Math.random() * NAME_ADJECTIVES.length)]
        const noun = NAME_NOUNS[Math.floor(Math.random() * NAME_NOUNS.length)]
        const candidate = `${adjective}${noun}`

        if (!usedNames.has(candidate)) {
            usedNames.add(candidate)
            persistUsedGeneratedNames(usedNames)
            return candidate
        }
    }

    const fallback = `${NAME_ADJECTIVES[Math.floor(Math.random() * NAME_ADJECTIVES.length)]}${NAME_NOUNS[Math.floor(Math.random() * NAME_NOUNS.length)]}${Math.floor(Math.random() * 900 + 100)}`
    usedNames.add(fallback)
    persistUsedGeneratedNames(usedNames)
    return fallback
}

function isWeakGenericName(name?: string) {
    if (!name) return true
    const trimmed = name.trim()
    if (!trimmed) return true

    return /^(微信用户|微信用户\d+|用户|用户\d+|wechatuser\d*)$/i.test(trimmed)
}

function resolveDisplayName(options: {
    preferredName?: string
    serverName?: string
    fallbackName: string
}) {
    const preferred = options.preferredName?.trim()
    if (preferred) return preferred

    const server = options.serverName?.trim()
    if (server && !isWeakGenericName(server)) {
        return server
    }

    return options.fallbackName
}

function makeFallbackProfile(name?: string): AuthProfile {
    const suffix = Math.floor(Math.random() * 9000 + 1000)
    const trimmedName = name?.trim()
    return {
        id: `demo-${Date.now()}-${suffix}`,
        account: `wx_demo_${suffix}`,
        name: trimmedName || generateDefaultDisplayName(),
        avatar: "",
        role: "user",
        points: 0,
        level: 1,
        followers: 0,
        following: 0,
        followingOrganizations: [],
        bio: "",
        tagline: "",
    }
}

export async function wechatDemoLogin(nickName?: string): Promise<AuthSession> {
    const demoCode = `demo-${Date.now()}-${Math.floor(Math.random() * 100000)}`
    const apiBase = getApiBase()

    try {
        const response = await fetch(`${apiBase}/auth/login/wechat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                code: demoCode,
                nickName: nickName?.trim() || undefined,
            }),
        })

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`)
        }

        const payload = unwrapApiResponse<{
            accessToken: string
            refreshToken: string
            profile?: Partial<AuthProfile>
        }>(await response.json())
        const fallbackProfile = makeFallbackProfile(nickName)
        const accessToken = payload.accessToken || `demo-access-${Date.now()}`
        const refreshToken = payload.refreshToken || `demo-refresh-${Date.now()}`
        const profile = normalizeProfile(payload.profile, {
            ...fallbackProfile,
            name: resolveDisplayName({
                preferredName: nickName,
                serverName: payload.profile?.name,
                fallbackName: fallbackProfile.name,
            }),
        })

        return {
            accessToken,
            refreshToken,
            profile,
        }
    } catch {
        const fallback = makeFallbackProfile(nickName)
        return {
            accessToken: `demo-access-${Date.now()}`,
            refreshToken: `demo-refresh-${Date.now()}`,
            profile: fallback,
        }
    }
}

export async function registerWithAccountPassword(options: {
    account: string
    password: string
    nickName: string
}): Promise<{ session?: AuthSession; error?: string }> {
    const fallback = makeFallbackProfile(options.nickName)
    try {
        const response = await fetch(`${getApiBase()}/auth/register/account`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(options),
        })

        const payload = unwrapApiResponse<{
            accessToken: string
            refreshToken: string
            profile?: Partial<AuthProfile>
        }>(await response.json())

        if (!response.ok) {
            return { error: "注册失败，请稍后再试" }
        }

        return {
            session: {
                accessToken: payload.accessToken || `account-access-${Date.now()}`,
                refreshToken: payload.refreshToken || `account-refresh-${Date.now()}`,
                profile: normalizeProfile(payload.profile, {
                    ...fallback,
                    account: options.account,
                    name: options.nickName,
                }),
            },
        }
    } catch {
        return { error: "无法连接服务端，请检查后端是否启动" }
    }
}

export async function signInWithAccountPassword(options: {
    account: string
    password: string
}): Promise<{ session?: AuthSession; error?: string }> {
    try {
        const response = await fetch(`${getApiBase()}/auth/login/account`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(options),
        })

        const payload = unwrapApiResponse<{
            accessToken: string
            refreshToken: string
            profile?: Partial<AuthProfile>
        }>(await response.json())

        if (!response.ok) {
            return { error: "账号或密码错误" }
        }

        return {
            session: {
                accessToken: payload.accessToken || `account-access-${Date.now()}`,
                refreshToken: payload.refreshToken || `account-refresh-${Date.now()}`,
                profile: normalizeProfile(payload.profile, makeFallbackProfile()),
            },
        }
    } catch {
        return { error: "无法连接服务端，请检查后端是否启动" }
    }
}

export function loadAuthSession(): AuthSession | null {
    if (typeof window === "undefined") return null
    try {
        const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw) as AuthSession

        if (!parsed?.profile?.id) {
            return null
        }

        if (parsed?.profile && isWeakGenericName(parsed.profile.name)) {
            const migrated = {
                ...parsed,
                profile: {
                    ...parsed.profile,
                    name: generateDefaultDisplayName(),
                    level: parsed.profile.level || levelFromPoints(parsed.profile.points || 0),
                    followers: parsed.profile.followers || 0,
                    following: parsed.profile.following || 0,
                    followingOrganizations: parsed.profile.followingOrganizations || [],
                    role: normalizeRole(parsed.profile.role),
                },
            }
            window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(migrated))
            return migrated
        }

        return parsed
    } catch {
        return null
    }
}

export function saveAuthSession(session: AuthSession) {
    if (typeof window === "undefined") return
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
}

export function clearAuthSession() {
    if (typeof window === "undefined") return
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
}

export async function syncSessionProfile(session: AuthSession): Promise<AuthSession> {
    try {
        const response = await fetch(`${getApiBase()}/auth/me`, {
            headers: {
                Authorization: `Bearer ${session.accessToken}`,
            },
        })

        if (!response.ok) {
            return session
        }

        const payload = unwrapApiResponse<Partial<AuthProfile>>(await response.json())
        const next: AuthSession = {
            ...session,
            profile: normalizeProfile(payload, session.profile),
        }
        saveAuthSession(next)
        return next
    } catch {
        return session
    }
}
