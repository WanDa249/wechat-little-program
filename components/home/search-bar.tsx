"use client"

import { Search, MapPin } from "lucide-react"
import Link from "next/link"

export function SearchBar() {
  return (
    <div className="sticky top-0 z-40 animate-fade-soft mt-1 mb-2">
      <div className="ios-pop-in ios-glass rounded-2xl mx-1 shadow-sm border border-white/50 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 px-3 py-2.5">
          <button className="ios-press flex items-center gap-1.5 text-[15px] font-medium text-foreground rounded-full px-2 py-1 transition-colors hover:bg-black/5">
            <span className="max-w-20 truncate">武汉</span>
            <MapPin className="h-4 w-4 text-[#0A84FF]" />
          </button>
          <Link
            href="/search"
            className="ios-press flex flex-1 items-center gap-2.5 rounded-full bg-black/[0.04] px-4 py-2 ring-1 ring-black/[0.02]"
          >
            <Search className="h-[18px] w-[18px] text-muted-foreground/60" />
            <span className="text-[15px] text-muted-foreground/60">搜索活动、主办方...</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
