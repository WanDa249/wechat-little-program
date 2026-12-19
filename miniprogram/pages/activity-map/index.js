const {
    CATEGORY_MAP,
    CATEGORY_OPTIONS,
    formatDistance,
    getSafeNavMetrics,
    haversineDistance,
    parseDateTime,
    request,
    toNumber
} = require("../../utils/request")

function normalizeActivity(item) {
    if (!item || !item.id) return null
    return {
        id: item.id,
        title: item.title || "活动",
        location: (item.location || "").trim(),
        cover: item.cover || "",
        date: item.date || "",
        time: item.time || "",
        category: item.category || "",
        latitude: toNumber(item.latitude, 30.5132),
        longitude: toNumber(item.longitude, 114.4336),
        organizationName: (item.organization && item.organization.name) || "官方活动",
        distanceMeters: Number.NaN
    }
}

function buildMarkers(activities, selectedId) {
    return activities.map((item, index) => {
        const isSelected = item.id === selectedId
        return {
            id: index + 1,
            activityId: item.id,
            latitude: item.latitude,
            longitude: item.longitude,
            width: isSelected ? 34 : 28,
            height: isSelected ? 34 : 28,
            callout: {
                content: item.title,
                color: isSelected ? "#ffffff" : "#111827",
                fontSize: 12,
                borderRadius: 8,
                bgColor: isSelected ? "#0a84ff" : "#ffffff",
                padding: 6,
                display: isSelected ? "ALWAYS" : "BYCLICK"
            }
        }
    })
}

function filterAndSortActivities(activities, activeCategory, activeFilter) {
    let list = activities
    if (activeCategory !== "all") {
        const mappedName = CATEGORY_MAP[activeCategory] || ""
        list = list.filter((item) => item.category === mappedName || item.category === activeCategory)
    }

    const sorted = [...list]
    if (activeFilter === "time") {
        sorted.sort((a, b) => parseDateTime(a.date, a.time) - parseDateTime(b.date, b.time))
    } else {
        sorted.sort((a, b) => {
            const aDistance = Number.isFinite(a.distanceMeters) ? a.distanceMeters : Number.MAX_SAFE_INTEGER
            const bDistance = Number.isFinite(b.distanceMeters) ? b.distanceMeters : Number.MAX_SAFE_INTEGER
            return aDistance - bDistance
        })
    }
    return sorted
}

Page({
    data: {
        navTopPx: 44,
        capsuleRightPx: 96,
        loading: true,
        error: "",
        locationDenied: false,
        scale: 15,
        latitude: 30.5132,
        longitude: 114.4336,
        distanceText: "定位中...",
        mode: "discover",
        activeFilter: "distance",
        activeCategory: "all",
        categories: CATEGORY_OPTIONS,
        activities: [],
        filteredActivities: [],
        activityId: "",
        activity: {
            id: "",
            title: "活动地图",
            location: "",
            cover: "",
            date: "",
            time: "",
            latitude: 30.5132,
            longitude: 114.4336
        },
        userLatitude: null,
        userLongitude: null,
        markers: []
    },

    refreshTimer: null,

    onLoad(query) {
        const { navTopPx, capsuleRightPx } = getSafeNavMetrics()
        const activityId = query.activityId || query.id || ""
        const presetTitle = query.title ? decodeURIComponent(query.title) : "活动地图"
        const presetLocation = query.location ? decodeURIComponent(query.location) : ""
        const presetLatitude = toNumber(query.latitude || query.lat, 30.5132)
        const presetLongitude = toNumber(query.longitude || query.lng, 114.4336)

        this.setData({
            navTopPx,
            capsuleRightPx,
            activityId,
            mode: activityId ? "detail" : "discover",
            latitude: presetLatitude,
            longitude: presetLongitude,
            activity: {
                id: activityId,
                title: presetTitle,
                location: presetLocation,
                cover: "",
                date: query.date || "",
                time: query.time || "",
                latitude: presetLatitude,
                longitude: presetLongitude
            },
            markers: activityId
                ? buildMarkers(
                      [
                          {
                              id: activityId,
                              title: presetTitle,
                              latitude: presetLatitude,
                              longitude: presetLongitude
                          }
                      ],
                      activityId
                  )
                : []
        })

        if (activityId) {
            this.fetchActivity(activityId)
            this.startDetailPolling()
        } else {
            this.fetchActivities()
        }

        this.requestUserLocation()
    },

    onShow() {
        if (this.data.mode === "detail" && this.data.activityId) {
            this.startDetailPolling()
        }
    },

    onHide() {
        this.stopDetailPolling()
    },

    onUnload() {
        this.stopDetailPolling()
    },

    startDetailPolling() {
        this.stopDetailPolling()
        if (!this.data.activityId) return
        this.refreshTimer = setInterval(() => {
            this.fetchActivity(this.data.activityId)
        }, 20000)
    },

    stopDetailPolling() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer)
            this.refreshTimer = null
        }
    },

    requestUserLocation() {
        wx.getLocation({
            type: "gcj02",
            success: (res) => {
                this.setData(
                    {
                        userLatitude: res.latitude,
                        userLongitude: res.longitude,
                        locationDenied: false
                    },
                    () => {
                        if (this.data.mode === "detail") {
                            this.recomputeDetailDistance()
                        } else {
                            this.recomputeDiscoverState()
                        }
                    }
                )
            },
            fail: () => {
                this.setData({
                    locationDenied: true,
                    distanceText: "未开启定位"
                })
            }
        })
    },

    openLocationSetting() {
        wx.openSetting({
            success: (res) => {
                if (res && res.authSetting && res.authSetting["scope.userLocation"]) {
                    this.requestUserLocation()
                }
            }
        })
    },

    recomputeDetailDistance() {
        const { userLatitude, userLongitude, activity } = this.data
        if (Number.isFinite(userLatitude) && Number.isFinite(userLongitude) && activity) {
            const meters = haversineDistance(
                userLatitude,
                userLongitude,
                toNumber(activity.latitude, this.data.latitude),
                toNumber(activity.longitude, this.data.longitude)
            )
            this.setData({ distanceText: formatDistance(meters) })
        }
    },

    fetchActivity(activityId) {
        request({ path: `/activities/${encodeURIComponent(activityId)}` })
            .then((activity) => {
                if (!activity || !activity.id) {
                    this.setData({ loading: false, error: "未找到活动地图数据" })
                    return
                }

                const latitude = toNumber(activity.latitude, this.data.latitude)
                const longitude = toNumber(activity.longitude, this.data.longitude)
                const nextActivity = {
                    id: activity.id,
                    title: activity.title || "活动地图",
                    location: (activity.location || "").trim(),
                    cover: activity.cover || "",
                    date: activity.date || "",
                    time: activity.time || "",
                    latitude,
                    longitude
                }

                this.setData(
                    {
                        loading: false,
                        error: "",
                        latitude,
                        longitude,
                        activity: nextActivity,
                        markers: buildMarkers([nextActivity], nextActivity.id)
                    },
                    () => this.recomputeDetailDistance()
                )
            })
            .catch((err) => {
                this.setData({ loading: false, error: (err && err.message) || "地图加载失败，请检查网络或后端服务" })
            })
    },

    fetchActivities() {
        this.setData({ loading: true, error: "" })
        request({ path: "/activities?pageSize=100" })
            .then((raw) => {
                const list = Array.isArray(raw && raw.list) ? raw.list : []
                const activities = list.map(normalizeActivity).filter(Boolean)
                this.setData({ loading: false, error: "", activities }, () => {
                    this.recomputeDiscoverState()
                })
            })
            .catch((err) => {
                this.setData({ loading: false, error: (err && err.message) || "地图加载失败，请检查网络或后端服务" })
            })
    },

    recomputeDiscoverState() {
        const {
            activities,
            activeCategory,
            activeFilter,
            userLatitude,
            userLongitude,
            activity,
            locationDenied
        } = this.data

        const hasUserLocation = Number.isFinite(userLatitude) && Number.isFinite(userLongitude)
        const withDistance = (activities || []).map((item) => {
            if (hasUserLocation) {
                return {
                    ...item,
                    distanceMeters: haversineDistance(userLatitude, userLongitude, item.latitude, item.longitude)
                }
            }
            return item
        })

        const filtered = filterAndSortActivities(withDistance, activeCategory, activeFilter)
        const preserved = activity && activity.id ? filtered.find((item) => item.id === activity.id) : null
        const selected =
            preserved ||
            filtered[0] || {
                id: "",
                title: "暂无匹配活动",
                location: "",
                cover: "",
                date: "",
                time: "",
                latitude: this.data.latitude,
                longitude: this.data.longitude,
                organizationName: "",
                distanceMeters: Number.NaN
            }

        this.setData({
            filteredActivities: filtered,
            markers: buildMarkers(filtered, selected.id),
            activity: selected,
            latitude: toNumber(selected.latitude, this.data.latitude),
            longitude: toNumber(selected.longitude, this.data.longitude),
            distanceText: hasUserLocation
                ? formatDistance(selected.distanceMeters)
                : locationDenied
                  ? "未开启定位"
                  : "定位中..."
        })
    },

    selectActivity(target) {
        if (!target) return
        const { filteredActivities, userLatitude, userLongitude, locationDenied } = this.data
        const hasUserLocation = Number.isFinite(userLatitude) && Number.isFinite(userLongitude)
        this.setData({
            activity: target,
            latitude: target.latitude,
            longitude: target.longitude,
            markers: buildMarkers(filteredActivities, target.id),
            distanceText: hasUserLocation
                ? formatDistance(target.distanceMeters)
                : locationDenied
                  ? "未开启定位"
                  : "距离未知"
        })
    },

    onMarkerTap(event) {
        wx.vibrateShort({ type: "light" })
        if (this.data.mode === "detail") return
        const markerId = Number(event && event.detail && event.detail.markerId)
        const marker = (this.data.markers || []).find((item) => Number(item.id) === markerId)
        if (!marker) return
        const target = (this.data.filteredActivities || []).find((item) => item.id === marker.activityId)
        this.selectActivity(target)
    },

    onFilterTap(event) {
        const filter = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.filter
        if (!filter || filter === this.data.activeFilter) return
        this.setData({ activeFilter: filter }, () => this.recomputeDiscoverState())
    },

    onCategoryTap(event) {
        const category = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.category
        if (!category || category === this.data.activeCategory) return
        this.setData({ activeCategory: category }, () => this.recomputeDiscoverState())
    },

    onActivityTap(event) {
        const activityId = event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.activityId
        if (!activityId) return
        const target = (this.data.filteredActivities || []).find((item) => item.id === activityId)
        this.selectActivity(target)
    },

    openDetail() {
        const id = this.data.activity && this.data.activity.id
        if (!id) {
            wx.showToast({ title: "请先选择一个活动", icon: "none" })
            return
        }
        wx.navigateTo({ url: `/pages/activity-detail/index?id=${encodeURIComponent(id)}` })
    },

    openNavigation() {
        const { latitude, longitude, activity } = this.data
        wx.openLocation({
            latitude,
            longitude,
            scale: 18,
            name: (activity && activity.title) || "活动地点",
            address: (activity && activity.location) || "活动地点"
        })
    },

    retryLoad() {
        if (this.data.mode === "detail" && this.data.activityId) {
            this.fetchActivity(this.data.activityId)
        } else {
            this.fetchActivities()
        }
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
