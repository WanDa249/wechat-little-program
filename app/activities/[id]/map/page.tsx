"use client"

import dynamic from "next/dynamic"
import { use } from "react"
import { Navigation, MapPin } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { apiClient } from "@/lib/api-client"
import type { Activity } from "@/lib/domain-types"
import { SmartBackButton } from "@/components/smart-back-button"
import { cn } from "@/lib/utils"
import { toMapPoint } from "@/lib/map-coordinates"

const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false })
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false })
const CircleMarker = dynamic(() => import("react-leaflet").then((mod) => mod.CircleMarker), { ssr: false })
const Popup = dynamic(() => import("react-leaflet").then((mod) => mod.Popup), { ssr: false })

const AMAP_TILE_URL = "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&style=8&x={x}&y={y}&z={z}"
const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
const AMAP_PROBE_URL = "https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&style=8&x=13264&y=6422&z=14"

function formatDistanceMeters(distanceMeters: number | null) {
    if (distanceMeters === null || !Number.isFinite(distanceMeters)) {
        return "2.5 km"
    }
    if (distanceMeters < 1000) {
        return `${Math.max(1, Math.round(distanceMeters))} m`
    }
    return `${(distanceMeters / 1000).toFixed(1)} km`
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number) {
    const toRad = (deg: number) => (deg * Math.PI) / 180
    const earthRadius = 6371000
    const dLat = toRad(lat2 - lat1)
    const dLng = toRad(lng2 - lng1)
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
    return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export default function ActivityMapPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = use(params)
    const [activity, setActivity] = useState<Activity | null>(null)
    const [distanceMeters, setDistanceMeters] = useState<number | null>(null)
    const [tileUrl, setTileUrl] = useState(AMAP_TILE_URL)
    const isUsingAmap = tileUrl === AMAP_TILE_URL
    const shouldConvertForAmap = isUsingAmap && process.env.NEXT_PUBLIC_ACTIVITY_COORDINATE_SYSTEM === "wgs84"

    useEffect(() => {
        if (typeof window === "undefined") return
        const tester = new Image()
        tester.onload = () => setTileUrl(AMAP_TILE_URL)
        tester.onerror = () => setTileUrl(OSM_TILE_URL)
        tester.src = `${AMAP_PROBE_URL}&_t=${Date.now()}`
    }, [])

    useEffect(() => {
        let mounted = true

        const fetchActivity = async () => {
            try {
                const result = await apiClient.getActivity(id)
                if (!mounted) return
                setActivity(result)
            } catch {
                if (!mounted) return
                setActivity(null)
            }
        }

        void fetchActivity()
        const timer = window.setInterval(() => {
            void fetchActivity()
        }, 20000)

        return () => {
            mounted = false
            window.clearInterval(timer)
        }
    }, [id])

    useEffect(() => {
        if (!activity) return
        if (typeof window === "undefined" || !navigator.geolocation) return

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const meters = haversineDistance(
                    position.coords.latitude,
                    position.coords.longitude,
                    activity.latitude,
                    activity.longitude
                )
                setDistanceMeters(meters)
            },
            () => {
                setDistanceMeters(null)
            },
            { enableHighAccuracy: true, maximumAge: 300000, timeout: 10000 }
        )

    }, [activity])

    useEffect(() => {
        if (typeof window === "undefined") return

        const styleId = "leaflet-map-patch-style"
        if (document.getElementById(styleId)) return

        const style = document.createElement("style")
        style.id = styleId
        style.innerHTML = `
            .leaflet-container { width: 100%; height: 100%; background: #e5e7eb; }
            .leaflet-control-attribution, .leaflet-control-zoom { display: none !important; }
            .leaflet-popup-content-wrapper { border-radius: 10px; }
        `
        document.head.appendChild(style)

        return () => {
            const el = document.getElementById(styleId)
            if (el) {
                el.remove()
            }
        }
    }, [])

    const displayLocation = activity?.location.trim() || ""
    const destinationName = activity?.title || "活动地点"
    const mapPoint = useMemo<[number, number]>(() => {
        if (!activity) return [30.515, 114.418]
        return toMapPoint(activity.latitude, activity.longitude, shouldConvertForAmap)
    }, [activity, shouldConvertForAmap])

    const gaodeDestination = activity
        ? `${mapPoint[1]},${mapPoint[0]},${encodeURIComponent(destinationName)}`
        : ""
    const distanceText = formatDistanceMeters(distanceMeters)

    if (!activity) {
        return (
            <div className="flex min-h-[100dvh] items-center justify-center bg-[#F2F2F7]">
                <div className="flex flex-col items-center gap-3">
                    <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-black/[0.03]">
                        <MapPin className="h-[32px] w-[32px] text-black/15" />
                    </div>
                    <p className="text-[15px] font-semibold text-muted-foreground/70">未找到活动地图</p>
                </div>
            </div>
        )
    }

    return (
        <div className="relative min-h-[100dvh] bg-[#F2F2F7] overflow-hidden">
            {/* 顶层悬浮导航 */}
            <div className="absolute left-5 top-0 z-40 pt-12">
                <SmartBackButton
                    fallbackHref={`/activities/${id}`}
                    ariaLabel="返回"
                    className="ios-press flex h-[44px] w-[44px] items-center justify-center rounded-full bg-white/80 shadow-sm ring-1 ring-black/[0.04] backdrop-blur-xl"
                />
            </div>

            {/* 地图区域 - 真实地图 */}
            <div className="relative h-[65dvh] w-full bg-[#E5E5EA]">
                <MapContainer
                    key={`${activity.latitude}-${activity.longitude}-${isUsingAmap ? "gcj" : "wgs"}`}
                    center={mapPoint}
                    zoom={16}
                    scrollWheelZoom
                    preferCanvas
                    className="h-full w-full"
                >
                    <TileLayer
                        url={tileUrl}
                        subdomains={["1", "2", "3", "4"]}
                        crossOrigin="anonymous"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    <CircleMarker
                        center={mapPoint}
                        radius={12}
                        pathOptions={{ color: "#0A84FF", fillColor: "#0A84FF", fillOpacity: 0.35, weight: 2 }}
                    >
                        <Popup>{activity.title}</Popup>
                    </CircleMarker>
                </MapContainer>
            </div>

            {/* 底部信息面板 */}
            <div className="absolute bottom-0 left-0 right-0 z-30 pb-0 transition-transform duration-500 ease-spring">
                <div className="ios-glass ios-surface overflow-hidden rounded-t-[2rem] bg-white/80 p-6 pb-safe ring-1 ring-black/[0.04]">
                    {/* 面板拉手 */}
                    <div className="mx-auto mb-6 h-1.5 w-10 shrink-0 rounded-full bg-black/10" />

                    <div className="stagger-item [animation-delay:100ms]">
                        <h1 className="line-clamp-2 text-[22px] font-bold leading-[1.3] text-foreground tracking-tight">
                            {activity.title}
                        </h1>

                        {displayLocation && (
                            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-black/[0.02] p-3.5 ring-1 ring-black/[0.02]">
                                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/[0.04]">
                                    <MapPin className="h-4 w-4 text-[#0A84FF]" />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-[15px] font-semibold text-foreground leading-snug">{displayLocation}</span>
                                    <span className="text-[13px] font-medium text-muted-foreground/80">距离您大约 {distanceText}</span>
                                </div>
                            </div>
                        )}

                        <div className="mt-3 flex items-center gap-3">
                            <div className="flex flex-1 items-center gap-2 rounded-2xl bg-black/[0.02] px-3.5 py-3 ring-1 ring-black/[0.02]">
                                <span className="flex h-1.5 w-1.5 shrink-0 rounded-full bg-[#34C759]" />
                                <span className="font-num text-[13px] font-medium text-muted-foreground/90">{activity.date}</span>
                            </div>
                            <div className="flex flex-1 items-center gap-2 rounded-2xl bg-black/[0.02] px-3.5 py-3 ring-1 ring-black/[0.02]">
                                <span className="flex h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF9500]" />
                                <span className="font-num text-[13px] font-medium text-muted-foreground/90">{activity.time}</span>
                            </div>
                        </div>
                    </div>

                    <div className="stagger-item mt-6 [animation-delay:200ms]">
                        <button
                            type="button"
                            onClick={() => {
                                if (typeof window === "undefined") return
                                window.open(
                                    `https://uri.amap.com/navigation?to=${gaodeDestination}&mode=car&policy=1&src=wechat-little-program`,
                                    "_blank",
                                    "noopener,noreferrer"
                                )
                            }}
                            className="ios-press flex w-full items-center justify-center gap-2 rounded-full bg-[#0A84FF] py-4 text-[17px] font-bold text-white shadow-md shadow-[#0A84FF]/20 active:bg-[#007AFF]"
                        >
                            <Navigation className="h-5 w-5" />
                            导航前往
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
