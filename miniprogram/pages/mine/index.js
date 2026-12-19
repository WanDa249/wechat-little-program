const {
    ensureWechatLogin,
    getSafeNavMetrics,
    getSession,
    getSessionToken,
    logoutSession,
    request,
    resolveAssetUrl
} = require("../../utils/request")

Page({
    data: {
        navTopPx: 44,
        navHeightPx: 32,
        loggedIn: false,
        loggingIn: false,
        loading: false,
        error: "",
        activeTab: "registrations",
        profile: null,
        registrations: [],
        favorites: []
    },

    onLoad() {
        const { navTopPx, navHeightPx } = getSafeNavMetrics()
        this.setData({ navTopPx, navHeightPx })
    },

    onShow() {
        this.syncAndLoad()
    },

    onPullDownRefresh() {
        this.syncAndLoad().finally(() => {
            wx.stopPullDownRefresh()
        })
    },

    syncAndLoad() {
        const token = getSessionToken()
        const session = getSession()
        if (!token) {
            this.setData({
                loggedIn: false,
                loading: false,
                error: "",
                profile: null,
                registrations: [],
                favorites: []
            })
            return Promise.resolve()
        }

        this.setData({
            loggedIn: true,
            loading: true,
            error: "",
            profile: (session && session.profile) || this.data.profile
        })

        return Promise.all([
            request({ path: "/auth/me", needAuth: true }),
            request({ path: "/activities/me/registrations", needAuth: true }),
            request({ path: "/activities/me/favorites", needAuth: true })
        ])
            .then(([me, regs, favs]) => {
                const registrations = (Array.isArray(regs) ? regs : [])
                    .filter((item) => item && item.activity)
                    .map((item) => ({
                        id: item.id,
                        status: item.status || "approved",
                        createdAt: item.createdAt || "",
                        activityId: item.activity.id,
                        title: item.activity.title || "校园活动",
                        date: item.activity.date || "",
                        time: item.activity.time || "",
                        location: item.activity.location || "地点待定",
                        category: item.activity.category || "",
                        cover: resolveAssetUrl(item.activity.cover || "")
                    }))

                const favorites = (Array.isArray(favs) ? favs : [])
                    .filter((item) => item && item.id)
                    .map((item) => ({
                        activityId: item.id,
                        title: item.title || "校园活动",
                        date: item.date || "",
                        time: item.time || "",
                        location: item.location || "地点待定",
                        category: item.category || "",
                        cover: resolveAssetUrl(item.cover || "")
                    }))

                this.setData({
                    loggedIn: true,
                    loading: false,
                    error: "",
                    profile: me || this.data.profile,
                    registrations,
                    favorites
                })
            })
            .catch((err) => {
                const stillHasToken = Boolean(getSessionToken())
                this.setData({
                    loggedIn: stillHasToken,
                    loading: false,
                    error: stillHasToken ? (err && err.message) || "加载个人数据失败" : ""
                })
            })
    },

    handleLogin() {
        if (this.data.loggingIn) return
        this.setData({ loggingIn: true, error: "" })
        ensureWechatLogin()
            .then(() => {
                this.setData({ loggingIn: false })
                wx.showToast({ title: "登录成功", icon: "success" })
                this.syncAndLoad()
            })
            .catch((err) => {
                this.setData({ loggingIn: false })
                wx.showToast({ title: (err && err.message) || "登录失败", icon: "none" })
            })
    },

    handleLogout() {
        wx.showModal({
            title: "退出登录",
            content: "确定退出当前账号吗？",
            success: (res) => {
                if (!res.confirm) return
                logoutSession().then(() => {
                    this.setData({
                        loggedIn: false,
                        profile: null,
                        registrations: [],
                        favorites: [],
                        error: ""
                    })
                    wx.showToast({ title: "已退出", icon: "success" })
                })
            }
        })
    },

    onTabTap(event) {
        const tab = event.currentTarget.dataset.tab
        if (!tab || tab === this.data.activeTab) return
        this.setData({ activeTab: tab })
    },

    openDetail(event) {
        const id = event.currentTarget.dataset.id
        if (!id) return
        wx.navigateTo({ url: `/pages/activity-detail/index?id=${encodeURIComponent(id)}` })
    },

    openMap() {
        wx.navigateTo({ url: "/pages/activity-map/index" })
    }
})
