const DEFAULT_DEV_API_BASE = "http://127.0.0.1:3200/api"
// 发布前请替换为已备案并加入小程序 request 合法域名的正式 HTTPS API 地址
const DEFAULT_RELEASE_API_BASE = ""

const CATEGORY_MAP = {
    outdoor: "户外运动",
    business: "商业活动",
    culture: "文化艺术",
    "parent-child": "亲子活动",
    fitness: "运动健身",
    social: "社交聚会",
    lecture: "学术讲座",
    volunteer: "志愿公益",
    music: "音乐演出",
    club: "社团招新",
    contest: "竞赛活动",
    movie: "电影放映",
    handmade: "手作工坊"
}

const CATEGORY_OPTIONS = [
    { id: "all", name: "全部" },
    { id: "lecture", name: "讲座" },
    { id: "outdoor", name: "户外" },
    { id: "culture", name: "文化" },
    { id: "social", name: "社交" },
    { id: "volunteer", name: "公益" },
    { id: "contest", name: "竞赛" },
    { id: "music", name: "演出" }
]

function getEnvVersion() {
    try {
        if (typeof wx !== "undefined" && typeof wx.getAccountInfoSync === "function") {
            const info = wx.getAccountInfoSync()
            if (info && info.miniProgram && info.miniProgram.envVersion) {
                return info.miniProgram.envVersion
            }
        }
    } catch (_) { }
    return "develop"
}

function isDevtools() {
    return typeof __wxConfig !== "undefined" && __wxConfig.platform === "devtools"
}

function resolveApiBase() {
    const envVersion = getEnvVersion()
    if (envVersion !== "release") {
        try {
            const custom = wx.getStorageSync("mini-api-base")
            if (custom && typeof custom === "string" && custom.trim()) {
                return custom.trim().replace(/\/+$/, "")
            }
        } catch (_) { }
    }

    if (envVersion === "release") {
        return DEFAULT_RELEASE_API_BASE
    }
    return isDevtools() ? DEFAULT_DEV_API_BASE : DEFAULT_RELEASE_API_BASE
}

function getApiBase() {
    const app = typeof getApp === "function" ? getApp() : null
    if (app && app.globalData && app.globalData.apiBase) {
        return String(app.globalData.apiBase).replace(/\/+$/, "")
    }
    return resolveApiBase()
}

function getSession() {
    try {
        const raw = wx.getStorageSync("wechat-demo-auth-session")
        if (raw) {
            return typeof raw === "string" ? JSON.parse(raw) : raw
        }
        const adminRaw = wx.getStorageSync("admin-auth-session")
        if (adminRaw) {
            return typeof adminRaw === "string" ? JSON.parse(adminRaw) : adminRaw
        }
    } catch (_) { }
    return null
}

function saveSession(session) {
    try {
        wx.setStorageSync("wechat-demo-auth-session", session)
    } catch (_) { }
}

function clearSession() {
    try {
        wx.removeStorageSync("wechat-demo-auth-session")
    } catch (_) { }
}

function getApiOrigin() {
    const apiBase = getApiBase()
    if (!apiBase) return ""
    return apiBase.replace(/\/api\/?$/i, "")
}

function resolveAssetUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return ""
    const trimmed = rawUrl.trim()
    if (!trimmed) return ""
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) {
        return trimmed
    }
    const origin = getApiOrigin()
    if (!origin) return ""
    return `${origin}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`
}

function getSessionToken() {
    const session = getSession()
    return (session && session.accessToken) || ""
}

function logoutSession() {
    const session = getSession()
    const refreshToken = session && session.refreshToken ? session.refreshToken : ""
    const finish = () => {
        clearSession()
        return { success: true }
    }
    if (!getSessionToken()) {
        return Promise.resolve(finish())
    }
    return request({
        path: "/auth/logout",
        method: "POST",
        data: refreshToken ? { refreshToken } : {},
        needAuth: true
    })
        .then(finish)
        .catch(finish)
}

function unwrapPayload(raw) {
    if (raw && typeof raw === "object" && Object.prototype.hasOwnProperty.call(raw, "data")) {
        return raw.data
    }
    return raw
}

function request({ path, method = "GET", data, needAuth = false }) {
    const apiBase = getApiBase()
    if (!apiBase) {
        return Promise.reject(new Error("未配置后端 API 地址，请先在开发调试面板填写"))
    }

    const token = getSessionToken()
    if (needAuth && !token) {
        return Promise.reject(new Error("请先登录"))
    }

    return new Promise((resolve, reject) => {
        wx.request({
            url: `${apiBase}${path}`,
            method,
            data,
            timeout: 12000,
            header: {
                ...(data ? { "Content-Type": "application/json" } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            success: (res) => {
                const statusCode = res ? res.statusCode : 0
                const body = res ? res.data : null
                if (statusCode >= 200 && statusCode < 300) {
                    resolve(unwrapPayload(body))
                    return
                }
                if (statusCode === 401) {
                    clearSession()
                }
                const message =
                    (body && typeof body === "object" && (body.message || (body.error && body.error.message))) ||
                    `请求失败 (${statusCode})`
                reject(new Error(Array.isArray(message) ? message.join("；") : String(message)))
            },
            fail: () => {
                reject(new Error("网络异常，请检查后端服务或域名配置"))
            }
        })
    })
}

function ensureWechatLogin() {
    const existing = getSession()
    if (existing && existing.accessToken) {
        return Promise.resolve(existing)
    }

    return new Promise((resolve, reject) => {
        wx.login({
            success: (loginRes) => {
                if (!loginRes || !loginRes.code) {
                    reject(new Error("获取微信登录凭证失败"))
                    return
                }
                request({
                    path: "/auth/login/wechat",
                    method: "POST",
                    data: { code: loginRes.code }
                })
                    .then((session) => {
                        if (!session || !session.accessToken) {
                            reject(new Error("登录响应异常"))
                            return
                        }
                        saveSession(session)
                        resolve(session)
                    })
                    .catch(reject)
            },
            fail: () => {
                reject(new Error("调用微信登录失败"))
            }
        })
    })
}

function parseDateTime(date, time) {
    const raw = `${date || ""} ${time || ""}`.trim()
    if (!raw) return Number.MAX_SAFE_INTEGER
    // iOS WKWebView/JSCore 不支持 YYYY-MM-DD HH:mm，必须转为 YYYY/MM/DD HH:mm
    const normalized = raw.replace(/-/g, "/")
    const ms = new Date(normalized).getTime()
    return Number.isFinite(ms) ? ms : Number.MAX_SAFE_INTEGER
}

function toNumber(value, fallback) {
    const num = Number(value)
    return Number.isFinite(num) ? num : fallback
}

function haversineDistance(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180
    const earthRadius = 6371000
    const dLat = toRad(lat2 - lat1)
    const dLng = toRad(lng2 - lng1)
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
    return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function formatDistance(distanceMeters) {
    if (!Number.isFinite(distanceMeters)) return "距离未知"
    if (distanceMeters < 1000) return `${Math.max(1, Math.round(distanceMeters))}m`
    return `${(distanceMeters / 1000).toFixed(1)}km`
}

function getSafeNavMetrics() {
    try {
        const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null
        const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
        const statusBarHeight = (win && win.statusBarHeight) || 24
        if (menu && menu.top && menu.height) {
            return {
                navTopPx: menu.top,
                navHeightPx: menu.height,
                capsuleRightPx: win && win.windowWidth ? win.windowWidth - menu.left + 8 : 96
            }
        }
        return {
            navTopPx: statusBarHeight + 6,
            navHeightPx: 32,
            capsuleRightPx: 96
        }
    } catch (_) {
        return {
            navTopPx: 44,
            navHeightPx: 32,
            capsuleRightPx: 96
        }
    }
}

module.exports = {
    CATEGORY_MAP,
    CATEGORY_OPTIONS,
    getEnvVersion,
    resolveApiBase,
    getApiBase,
    getApiOrigin,
    resolveAssetUrl,
    getSession,
    saveSession,
    clearSession,
    getSessionToken,
    logoutSession,
    request,
    ensureWechatLogin,
    parseDateTime,
    toNumber,
    haversineDistance,
    formatDistance,
    getSafeNavMetrics
}
