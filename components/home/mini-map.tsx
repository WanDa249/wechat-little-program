"use client"

import dynamic from "next/dynamic"
import { useEffect, useMemo, useState } from "react"
import type { Activity } from "@/lib/domain-types"
import { cn } from "@/lib/utils"
import { toMapPoint } from "@/lib/map-coordinates"

interface MiniMapProps {
  activities: Activity[]
  onActivityClick?: (activity: Activity) => void
  expanded?: boolean
}

const MapContainer = dynamic(() => import("react-leaflet").then((mod) => mod.MapContainer), { ssr: false })
const TileLayer = dynamic(() => import("react-leaflet").then((mod) => mod.TileLayer), { ssr: false })
const CircleMarker = dynamic(() => import("react-leaflet").then((mod) => mod.CircleMarker), { ssr: false })
const Popup = dynamic(() => import("react-leaflet").then((mod) => mod.Popup), { ssr: false })

const AMAP_TILE_URL = "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&style=8&x={x}&y={y}&z={z}"
const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
const AMAP_PROBE_URL = "https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&style=8&x=13264&y=6422&z=14"

export function MiniMap({ activities, onActivityClick, expanded = false }: MiniMapProps) {
  const [hoveredActivity, setHoveredActivity] = useState<Activity | null>(null)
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

  const mappedActivities = useMemo(() => {
    return activities.map((item) => {
      const [mapLat, mapLng] = toMapPoint(item.latitude, item.longitude, shouldConvertForAmap)
      return {
        ...item,
        mapLat,
        mapLng,
      }
    })
  }, [activities, shouldConvertForAmap])

  const dynamicBounds = useMemo(() => {
    if (mappedActivities.length === 0) {
      return {
        minLat: 30.49,
        maxLat: 30.54,
        minLng: 114.37,
        maxLng: 114.45,
      }
    }

    const lats = mappedActivities.map((item) => item.mapLat)
    const lngs = mappedActivities.map((item) => item.mapLng)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLng = Math.min(...lngs)
    const maxLng = Math.max(...lngs)

    // 给边界留出缓冲，避免点贴边。
    const latPadding = Math.max((maxLat - minLat) * 0.2, 0.01)
    const lngPadding = Math.max((maxLng - minLng) * 0.2, 0.01)

    return {
      minLat: minLat - latPadding,
      maxLat: maxLat + latPadding,
      minLng: minLng - lngPadding,
      maxLng: maxLng + lngPadding,
    }
  }, [mappedActivities])

  const center = useMemo<[number, number]>(() => {
    if (mappedActivities.length === 0) {
      return [30.515, 114.418]
    }

    const avgLat = mappedActivities.reduce((sum, item) => sum + item.mapLat, 0) / mappedActivities.length
    const avgLng = mappedActivities.reduce((sum, item) => sum + item.mapLng, 0) / mappedActivities.length

    return [avgLat, avgLng]
  }, [mappedActivities])

  const zoomLevel = expanded ? 14 : 15

  const MapContent = ({ expanded = false }: { expanded?: boolean }) => (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10",
        expanded ? "h-full w-full" : "aspect-[16/9] w-full"
      )}
    >
      <MapContainer
        key={`${expanded}-${isUsingAmap ? "gcj" : "wgs"}`}
        center={center}
        zoom={zoomLevel}
        scrollWheelZoom={expanded}
        preferCanvas
        dragging
        className="h-full w-full"
      >
        <TileLayer
          url={tileUrl}
          subdomains={["1", "2", "3", "4"]}
          crossOrigin="anonymous"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        {mappedActivities.map((activity) => (
          <CircleMarker
            key={activity.id}
            center={[activity.mapLat, activity.mapLng]}
            radius={expanded ? 7 : 6}
            pathOptions={{ color: "#0A84FF", fillColor: "#0A84FF", fillOpacity: 0.36, weight: 2 }}
            eventHandlers={{
              click: () => {
                setHoveredActivity(activity)
                onActivityClick?.(activity)
              },
              mouseover: () => setHoveredActivity(activity),
              mouseout: () => setHoveredActivity((current) => (current?.id === activity.id ? null : current)),
            }}
          >
            <Popup>{activity.title}</Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {/* 悬停提示 */}
      {expanded && hoveredActivity && (
        <div className="absolute bottom-4 left-4 right-4 z-20 rounded-lg bg-card/95 p-3 shadow-lg backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <img
              src={hoveredActivity.cover}
              alt={hoveredActivity.title}
              className="h-12 w-12 rounded-lg object-cover"
            />
            <div className="flex-1 min-w-0">
              <h4 className="truncate font-medium text-foreground text-sm">
                {hoveredActivity.title}
              </h4>
              <p className="text-xs text-muted-foreground">
                {hoveredActivity.location.trim() ? `${hoveredActivity.location} · ` : ""}{hoveredActivity.distance}m
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  )

  return (
    <>
      <MapContent expanded={expanded} />
    </>
  )
}
