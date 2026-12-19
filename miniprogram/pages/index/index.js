const {
    CATEGORY_MAP,
    CATEGORY_OPTIONS,
    ensureWechatLogin,
    getApiBase,
    getEnvVersion,
    getSafeNavMetrics,
    getSession,
    request,
    resolveApiBase,
    resolveAssetUrl
} = require("../../utils/request")

const app = getApp()

Page({
    data: {
        navTopPx: 44,
        navHeightPx: 32,
        envVersion: "develop",
        showDebugEntry: false,
        debugOpen: false,
        apiBase: "",
        inputValue: "",
        debugMessage: "",
        userName: "",
        loggingIn: false,
        keyword: "",
        activeCategory: "all",
        categories: CATEGORY_OPTIONS,
        loading: true,
        error: "",
        activities: [],
        filteredActivities: []
    },

    onLoad() {
        const { navTopPx, navHeightPx } = getSafeNavMetrics()
        const envVersion = getEnvVersion()
        const apiBase = getApiBase()
        const session = getSession()
        this.setData({
            navTopPx,
            navHeightPx,
            envVersion,
            showDebugEntry: envVersion !== "release",
            apiBase,
            inputValue: apiBase,
            userName: (session && session.profile && session.profile.name) || ""
        })
        this.loadActivities()
    },

    onShow() {
        const apiBase = getApiBase()
        const session = getSession()
        this.setData({
            apiBase,
            inputValue: apiBase,
            userName: (session && session.profile && session.profile.name) || ""
        })
    },

    onPullDownRefresh() {
        this.loadActivities().finally(() => {
            wx.stopPullDownRefresh()
        })
    },

    loadActivities() {
        const apiBase = getApiBase()
        if (!apiBase) {
            this.setData({
                loading: false,
                error: "尚未配置后端地址",
                debugOpen: this.data.showDebugEntry,
                activities: [],
                filteredActivities: []
            })
            return Promise.resolve()
        }

        this.setData({ loading: true, error: "" })
        return request({ path: "/activities?pageSize=50" })
            .then((data) => {
                const rawList = Array.isArray(data && data.list) ? data.list : []
                const activities = rawList.map((item) => ({
                    id: item.id,
                    title: item.title || "校园活动",
                    category: item.category || "",
                    location: (item.location || "").trim() || "地点待定",
                    date: item.date || "",
                    time: item.time || "",
                    cover: resolveAssetUrl(item.cover || ""),
                    participants: Number(item.participants || 0),
                    maxParticipants: Number(item.maxParticipants || 0),
                    organizationName: (item.organization && item.organization.name) || "官方活动"
                }))
                this.setData({ loading: false, error: "", activities }, () => {
                    this.applyFilter()
                })
            })
            .catch((err) => {
                this.setData({
                    loading: false,
                    error: (err && err.message) || "活动加载失败",
                    activities: [],
                    filteredActivities: []
                })
            })
    },

    applyFilter() {
        const { activities, activeCategory, keyword } = this.data
        const cleanKeyword = (keyword || "").trim().toLowerCase()
        let list = activities || []

        if (activeCategory !== "all") {
            const mapped = CATEGORY_MAP[activeCategory] || ""
            list = list.filter((item) => item.category === mapped || item.category === activeCategory)
        }

        if (cleanKeyword) {
            list = list.filter((item) =>
                `${item.title} ${item.location} ${item.organizationName} ${item.category}`
                    .toLowerCase()
                    .includes(cleanKeyword)
            )
        }

        this.setData({ filteredActivities: list })
    },

    onSearchInput(event) {
        this.setData({ keyword: event.detail.value || "" }, () => this.applyFilter())
    },

    onClearSearch() {
        this.setData({ keyword: "" }, () => this.applyFilter())
    },

    onCategoryTap(event) {
        const category = event.currentTarget.dataset.category
        if (!category || category === this.data.activeCategory) return
        this.setData({ activeCategory: category }, () => this.applyFilter())
    },

    handleWechatLogin() {
        if (this.data.loggingIn) return
        this.setData({ loggingIn: true })
        ensureWechatLogin()
            .then((session) => {
                const name = (session && session.profile && session.profile.name) || "微信用户"
                this.setData({ userName: name, loggingIn: false })
                wx.showToast({ title: "登录成功", icon: "success" })
            })
            .catch((err) => {
                this.setData({ loggingIn: false })
                wx.showToast({ title: (err && err.message) || "登录失败", icon: "none" })
            })
    },

    openMap() {
        wx.navigateTo({ url: "/pages/activity-map/index" })
    },

    openDetail(event) {
        const id = event.currentTarget.dataset.id
        if (!id) return
        wx.navigateTo({ url: `/pages/activity-detail/index?id=${encodeURIComponent(id)}` })
    },

    toggleDebug() {
        this.setData({ debugOpen: !this.data.debugOpen, debugMessage: "" })
    },

    onApiInput(event) {
        this.setData({ inputValue: event.detail.value })
    },

    saveApiBase() {
        const value = (this.data.inputValue || "").trim().replace(/\/+$/, "")
        if (!value) {
            this.setData({ debugMessage: "请输入可访问的 API 地址" })
            return
        }
        wx.setStorageSync("mini-api-base", value)
        if (app && app.globalData) {
            app.globalData.apiBase = value
        }
        this.setData({
            apiBase: value,
            inputValue: value,
            debugMessage: "已保存并刷新列表"
        })
        this.loadActivities()
    },

    resetApiBase() {
        wx.removeStorageSync("mini-api-base")
        const fallback = resolveApiBase()
        if (app && app.globalData) {
            app.globalData.apiBase = fallback
        }
        this.setData({
            apiBase: fallback,
            inputValue: fallback,
            debugMessage: "已恢复默认地址"
        })
        this.loadActivities()
    }
})
