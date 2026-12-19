const {
    ensureWechatLogin,
    getSafeNavMetrics,
    getSessionToken,
    request,
    resolveAssetUrl
} = require("../../utils/request")

Page({
    data: {
        navTopPx: 44,
        navHeightPx: 32,
        activityId: "",
        loading: true,
        error: "",
        activity: null,
        isFavorite: false,
        registered: false,
        submittingFavorite: false,
        submittingRegister: false
    },

    onLoad(query) {
        const { navTopPx, navHeightPx } = getSafeNavMetrics()
        const activityId = query.id || query.activityId || ""
        this.setData({ navTopPx, navHeightPx, activityId })
        if (!activityId) {
            this.setData({ loading: false, error: "缺少活动 ID" })
            return
        }
        this.loadDetail()
    },

    loadDetail() {
        const { activityId } = this.data
        this.setData({ loading: true, error: "" })
        request({ path: `/activities/${encodeURIComponent(activityId)}` })
            .then((activity) => {
                const normalized = activity
                    ? { ...activity, cover: resolveAssetUrl(activity.cover || "") }
                    : null
                this.setData({ loading: false, error: "", activity: normalized })
                if (getSessionToken()) {
                    this.loadUserStatus()
                }
            })
            .catch((err) => {
                this.setData({ loading: false, error: (err && err.message) || "加载活动详情失败" })
            })
    },

    loadUserStatus() {
        const { activityId } = this.data
        Promise.all([
            request({ path: `/activities/${encodeURIComponent(activityId)}/favorite-status`, needAuth: true }).catch(() => null),
            request({ path: `/activities/${encodeURIComponent(activityId)}/registration-status`, needAuth: true }).catch(() => null)
        ]).then(([fav, reg]) => {
            this.setData({
                isFavorite: Boolean(fav && fav.isFavorite),
                registered: Boolean(reg && reg.status && reg.status !== "not_registered" && reg.status !== "cancelled")
            })
        })
    },

    handleToggleFavorite() {
        if (this.data.submittingFavorite || !this.data.activityId) return
        this.setData({ submittingFavorite: true })
        ensureWechatLogin()
            .then(() => {
                const method = this.data.isFavorite ? "DELETE" : "POST"
                return request({
                    path: `/activities/${encodeURIComponent(this.data.activityId)}/favorite`,
                    method,
                    needAuth: true
                })
            })
            .then((res) => {
                const next = Boolean(res && res.isFavorite)
                this.setData({ isFavorite: next, submittingFavorite: false })
                wx.showToast({ title: next ? "已收藏" : "已取消收藏", icon: "success" })
            })
            .catch((err) => {
                this.setData({ submittingFavorite: false })
                wx.showToast({ title: (err && err.message) || "操作失败", icon: "none" })
            })
    },

    handleRegister() {
        if (this.data.submittingRegister || this.data.registered || !this.data.activityId) return
        this.setData({ submittingRegister: true })
        ensureWechatLogin()
            .then(() =>
                request({
                    path: `/activities/${encodeURIComponent(this.data.activityId)}/registrations`,
                    method: "POST",
                    needAuth: true
                })
            )
            .then(() => {
                this.setData({ registered: true, submittingRegister: false })
                wx.showToast({ title: "报名成功", icon: "success" })
                this.loadDetail()
            })
            .catch((err) => {
                this.setData({ submittingRegister: false })
                wx.showToast({ title: (err && err.message) || "报名失败", icon: "none" })
            })
    },

    openActivityMap() {
        const activity = this.data.activity
        if (!activity) return
        const qs = [
            `id=${encodeURIComponent(activity.id)}`,
            `title=${encodeURIComponent(activity.title || "")}`,
            `location=${encodeURIComponent(activity.location || "")}`,
            `lat=${encodeURIComponent(activity.latitude || "")}`,
            `lng=${encodeURIComponent(activity.longitude || "")}`,
            `date=${encodeURIComponent(activity.date || "")}`,
            `time=${encodeURIComponent(activity.time || "")}`
        ].join("&")
        wx.navigateTo({ url: `/pages/activity-map/index?${qs}` })
    },

    handleBack() {
        const pages = getCurrentPages()
        if (pages.length > 1) {
            wx.navigateBack({ delta: 1 })
            return
        }
        wx.reLaunch({ url: "/pages/index/index" })
    }
})
