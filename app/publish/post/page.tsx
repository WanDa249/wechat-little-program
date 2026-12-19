"use client"

import { useEffect, useRef, useState, type ChangeEvent } from "react"
import Link from "next/link"
import { ImagePlus, Hash, Send } from "lucide-react"
import { AppShell } from "@/components/app-shell"
import { SmartBackButton } from "@/components/smart-back-button"
import { apiClient } from "@/lib/api-client"

export default function PublishPostPage() {
    const [title, setTitle] = useState("")
    const [content, setContent] = useState("")
    const [tagInput, setTagInput] = useState("")
    const [tags, setTags] = useState<string[]>([])
    const [images, setImages] = useState<string[]>([])
    const imageInputRef = useRef<HTMLInputElement | null>(null)
    const [submitting, setSubmitting] = useState(false)
    const [hint, setHint] = useState("")

    useEffect(() => {
        if (typeof window === "undefined") return

        const raw = window.localStorage.getItem("publish-post-draft")
        if (!raw) return

        try {
            const parsed = JSON.parse(raw) as {
                title?: string
                content?: string
                tags?: string[]
                images?: string[]
            }

            if (typeof parsed.title === "string") setTitle(parsed.title)
            if (typeof parsed.content === "string") setContent(parsed.content)
            if (Array.isArray(parsed.tags)) setTags(parsed.tags)
            if (Array.isArray(parsed.images)) setImages(parsed.images)

            void apiClient.savePostDraft(parsed as Record<string, unknown>)
                .then(() => {
                    window.localStorage.removeItem("publish-post-draft")
                    setHint("检测到本地草稿，已迁移到后端")
                })
                .catch(() => {
                    setHint("检测到本地草稿，但迁移到后端失败，请手动保存一次")
                })
        } catch {
            window.localStorage.removeItem("publish-post-draft")
        }
    }, [])

    const addTag = () => {
        const text = tagInput.trim()
        if (!text || tags.includes(text) || tags.length >= 6) return
        setTags((prev) => [...prev, text])
        setTagInput("")
    }

    const saveDraft = () => {
        const payload = {
            title,
            content,
            tags,
            images,
            savedAt: new Date().toISOString(),
        }
        void apiClient.savePostDraft(payload)
            .then(() => setHint("草稿已保存到后端"))
            .catch(() => setHint("草稿保存失败，请稍后重试"))
    }

    const addImage = () => {
        imageInputRef.current?.click()
    }

    const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files || [])
        if (files.length === 0) return
        if (images.length >= 9) {
            setHint("最多添加 9 张图片")
            return
        }
        const remaining = Math.max(0, 9 - images.length)
        const selected = files.slice(0, remaining)
        try {
            const uploaded = await Promise.all(selected.map(async (file) => apiClient.uploadImage(file)))
            setImages((prev) => [...prev, ...uploaded.map((item) => item.url)])
            setHint("图片已上传到后端")
        } catch {
            setHint("图片上传失败，请重试")
        }
        event.target.value = ""
    }

    const submitPost = async () => {
        const finalTitle = title.trim()
        const finalContent = content.trim()
        if (!finalTitle || !finalContent) {
            setHint("请先填写标题和正文")
            return
        }
        if (submitting) return
        setSubmitting(true)
        try {
            await apiClient.createPostPublish({
                title: finalTitle,
                content: finalContent,
                images,
                topics: tags,
            })
            setHint("图文已提交并进入后端闭环")
            setTitle("")
            setContent("")
            setTags([])
            setImages([])
            setTagInput("")
            if (typeof window !== "undefined") {
                window.localStorage.removeItem("publish-post-draft")
            }
        } catch {
            setHint("提交失败，请稍后重试")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <AppShell>
            <div className="sticky top-0 z-30 border-b border-white/70 coord-surface px-4 py-3 backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <SmartBackButton fallbackHref="/publish" ariaLabel="返回发布页" />
                        <h1 className="title-sub text-foreground">发布图文</h1>
                    </div>
                    <button onClick={saveDraft} className="ios-press ios-chip rounded-full border border-white/70 bg-white/68 px-3.5 py-1.5 text-xs font-semibold text-primary">
                        存草稿
                    </button>
                </div>
            </div>

            <div className="content-rhythm page-wall-publish space-y-4 px-4 py-4">
                <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="输入图文标题..."
                    className="ios-surface w-full rounded-2xl border border-white/70 bg-white/66 px-4 py-3 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/80"
                />

                <textarea
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder="分享活动故事、照片背后的瞬间和心得..."
                    className="ios-surface h-44 w-full resize-none rounded-2xl border border-white/70 bg-white/62 px-4 py-3 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/80"
                />

                <div className="rounded-2xl border border-dashed border-white/70 bg-white/42 p-4 backdrop-blur-sm">
                    <button onClick={addImage} className="ios-press ios-surface flex w-full items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/65 px-3 py-3 text-sm font-medium text-foreground/75">
                        <ImagePlus className="h-4 w-4" />
                        选择本地图片（最多9张）
                    </button>
                    <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        aria-label="选择本地图片"
                        onChange={(event) => void handleImageChange(event)}
                    />
                    {images.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                            {images.map((item, index) => (
                                <span key={`${item}-${index}`} className="rounded-full bg-white/65 px-2.5 py-1 ring-1 ring-black/[0.04]">图 {index + 1}</span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="ios-surface multi-card lux-card card-size-md rounded-2xl border border-white/70 p-4 shadow-[0_20px_36px_-28px_rgba(15,23,42,0.42)]">
                    <p className="mb-2 text-sm font-medium text-foreground">添加话题</p>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Hash className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <input
                                value={tagInput}
                                onChange={(event) => setTagInput(event.target.value)}
                                onKeyDown={(event) => event.key === "Enter" && addTag()}
                                placeholder="输入话题"
                                className="ios-surface w-full rounded-xl border border-white/70 bg-white/66 py-2.5 pl-9 pr-3 text-sm outline-none"
                            />
                        </div>
                        <button onClick={addTag} className="ios-press ios-chip rounded-xl border border-white/70 bg-white/66 px-3 text-sm font-medium text-primary">
                            添加
                        </button>
                    </div>
                    {tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {tags.map((tag) => (
                                <span key={tag} className="ios-chip rounded-full border border-white/70 bg-white/66 px-3 py-1 text-xs font-medium text-primary">#{tag}</span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="coord-surface rounded-2xl border border-white/70 p-4 text-xs text-muted-foreground">
                    发布后将进入审核流程，审核通过后会展示在活动广场。
                </div>

                <button
                    onClick={() => void submitPost()}
                    disabled={submitting}
                    className="ios-press ios-vivid-pill flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold text-primary-foreground shadow-[0_16px_28px_-18px_rgba(35,109,255,0.72)] disabled:opacity-70"
                >
                    <Send className="h-4 w-4" />
                    {submitting ? "提交中..." : "提交发布"}
                </button>
                {hint && (
                    <div className="rounded-2xl border border-white/70 bg-white/62 px-3 py-2 text-xs text-muted-foreground">{hint}</div>
                )}
            </div>
        </AppShell>
    )
}

