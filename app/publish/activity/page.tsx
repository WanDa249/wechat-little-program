"use client"

import { useEffect, useRef, useState } from "react"
import {
  Camera,
  MapPin,
  Calendar,
  Clock,
  Users,
  Tag,
  FileText,
  Plus,
  X,
  Building2,
  User,
  Phone,
  IdCard,
  GraduationCap,
  Upload,
  Trash2,
  ChevronDown
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/components/auth/auth-provider"
import { activityCategories } from "@/lib/catalog"
import { apiClient } from "@/lib/api-client"
import type { Organization } from "@/lib/domain-types"
import { cn } from "@/lib/utils"
import { SmartBackButton } from "@/components/smart-back-button"
import { InitialsAvatar } from "@/components/initials-avatar"

interface Organizer {
  name: string
  college: string
  studentId: string
  phone: string
}

interface TimelineItem {
  time: string
  content: string
}

function EstimatedDurationField({
  value,
  onChange
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-foreground">
        预计时长 <span className="text-destructive">*</span>
      </label>
      <div className="relative">
        <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-10"
          placeholder="例如：2小时30分钟"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  )
}

function TimelineEditor({
  timeline,
  onAdd,
  onUpdate,
  onRemove
}: {
  timeline: TimelineItem[]
  onAdd: () => void
  onUpdate: (index: number, field: keyof TimelineItem, value: string) => void
  onRemove: (index: number) => void
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="block text-sm font-medium text-foreground">
          活动流程（时间线） <span className="text-destructive">*</span>
        </label>
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Plus className="mr-1 h-4 w-4" />
          添加流程
        </Button>
      </div>
      <div className="space-y-3">
        {timeline.map((item, index) => (
          <div key={index} className="rounded-xl border border-border bg-muted/20 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">流程 {index + 1}</p>
              {timeline.length > 1 && (
                <button
                  onClick={() => onRemove(index)}
                  className="text-muted-foreground transition-colors hover:text-destructive"
                  title="删除流程"
                  aria-label="删除流程"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                placeholder="时间点，如 09:00"
                value={item.time}
                onChange={(e) => onUpdate(index, "time", e.target.value)}
              />
              <Input
                placeholder="流程内容，如 签到与分组"
                value={item.content}
                onChange={(e) => onUpdate(index, "content", e.target.value)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function RulesEditor({
  rules,
  inputValue,
  onInputChange,
  onAdd,
  onRemove
}: {
  rules: string[]
  inputValue: string
  onInputChange: (value: string) => void
  onAdd: () => void
  onRemove: (target: string) => void
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-foreground">
        活动规则 <span className="text-destructive">*</span>
      </label>
      <div className="flex items-center gap-2">
        <Input
          placeholder="输入规则条目，例如 迟到 15 分钟视为放弃名额"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onAdd()}
        />
        <Button variant="outline" size="icon" onClick={onAdd} title="添加规则" aria-label="添加规则">
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      {rules.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {rules.map((rule) => (
            <span key={rule} className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">
              {rule}
              <button onClick={() => onRemove(rule)} title="删除规则" aria-label="删除规则">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <p className="mt-1 text-xs text-muted-foreground">最多添加 8 条规则</p>
    </div>
  )
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ""))
    reader.onerror = () => reject(reader.error || new Error("读取文件失败"))
    reader.readAsDataURL(file)
  })
}

export default function PublishActivityPage() {
  const { profile } = useAuth()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const coverInputRef = useRef<HTMLInputElement | null>(null)
  const proposalInputRef = useRef<HTMLInputElement | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    location: "",
    date: "",
    time: "",
    estimatedDuration: "",
    maxParticipants: "",
    description: "",
    tags: [] as string[],
    organizationId: "",
  })

  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [newTag, setNewTag] = useState("")
  const [proposalFile, setProposalFile] = useState<string | null>(null)
  const [proposalFileUrl, setProposalFileUrl] = useState<string | null>(null)
  const [timeline, setTimeline] = useState<TimelineItem[]>([
    { time: "", content: "" }
  ])
  const [rules, setRules] = useState<string[]>([])
  const [newRule, setNewRule] = useState("")
  const [submitHint, setSubmitHint] = useState("")
  const [submitLoading, setSubmitLoading] = useState(false)

  // 主办者信息
  const [mainOrganizer, setMainOrganizer] = useState<Organizer>({
    name: "",
    college: "",
    studentId: "",
    phone: ""
  })

  // 联合组织者
  const [coOrganizers, setCoOrganizers] = useState<Organizer[]>([])
  const [showOrgDropdown, setShowOrgDropdown] = useState(false)

  useEffect(() => {
    let mounted = true
    apiClient.getOrganizations()
      .then((list) => {
        if (!mounted) return
        setOrganizations(list)
      })
      .catch(() => {
        if (!mounted) return
        setOrganizations([])
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return

    const raw = window.localStorage.getItem("publish-activity-draft")
    if (!raw) return

    try {
      const parsed = JSON.parse(raw) as {
        formData?: typeof formData
        coverImage?: string | null
        proposalFile?: string | null
        proposalFileUrl?: string | null
        timeline?: TimelineItem[]
        rules?: string[]
        mainOrganizer?: Organizer
        coOrganizers?: Organizer[]
      }

      if (parsed.formData) setFormData(parsed.formData)
      if (typeof parsed.coverImage === "string" || parsed.coverImage === null) setCoverImage(parsed.coverImage)
      if (typeof parsed.proposalFile === "string" || parsed.proposalFile === null) setProposalFile(parsed.proposalFile)
      if (typeof parsed.proposalFileUrl === "string" || parsed.proposalFileUrl === null) setProposalFileUrl(parsed.proposalFileUrl)
      if (Array.isArray(parsed.timeline) && parsed.timeline.length > 0) setTimeline(parsed.timeline)
      if (Array.isArray(parsed.rules)) setRules(parsed.rules)
      if (parsed.mainOrganizer) setMainOrganizer(parsed.mainOrganizer)
      if (Array.isArray(parsed.coOrganizers)) setCoOrganizers(parsed.coOrganizers)

      void apiClient.saveActivityDraft(parsed as Record<string, unknown>)
        .then(() => {
          window.localStorage.removeItem("publish-activity-draft")
          setSubmitHint("检测到本地草稿，已迁移到后端")
        })
        .catch(() => {
          setSubmitHint("检测到本地草稿，但迁移到后端失败，请手动保存一次")
        })
    } catch {
      window.localStorage.removeItem("publish-activity-draft")
    }
  }, [])

  const handleAddTag = () => {
    if (newTag && formData.tags.length < 5 && !formData.tags.includes(newTag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag]
      }))
      setNewTag("")
    }
  }

  const handleRemoveTag = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }))
  }

  const addCoOrganizer = () => {
    setCoOrganizers([...coOrganizers, { name: "", college: "", studentId: "", phone: "" }])
  }

  const updateCoOrganizer = (index: number, field: keyof Organizer, value: string) => {
    const updated = [...coOrganizers]
    updated[index][field] = value
    setCoOrganizers(updated)
  }

  const removeCoOrganizer = (index: number) => {
    setCoOrganizers(coOrganizers.filter((_, i) => i !== index))
  }

  const addTimelineItem = () => {
    setTimeline((prev) => [...prev, { time: "", content: "" }])
  }

  const updateTimelineItem = (index: number, field: keyof TimelineItem, value: string) => {
    setTimeline((prev) => prev.map((item, i) => (
      i === index ? { ...item, [field]: value } : item
    )))
  }

  const removeTimelineItem = (index: number) => {
    setTimeline((prev) => prev.filter((_, i) => i !== index))
  }

  const addRule = () => {
    const text = newRule.trim()
    if (!text || rules.includes(text) || rules.length >= 8) {
      return
    }
    setRules((prev) => [...prev, text])
    setNewRule("")
  }

  const removeRule = (target: string) => {
    setRules((prev) => prev.filter((rule) => rule !== target))
  }

  const selectedOrg = organizations.find(o => o.id === formData.organizationId)

  const handleSubmitAudit = async () => {
    if (!profile?.id) {
      setSubmitHint("请先登录后再提交")
      return
    }

    if (!formData.title.trim() || !formData.category || !formData.location.trim() || !formData.date || !formData.time || !formData.organizationId) {
      setSubmitHint("请先补全带 * 的必填项")
      return
    }

    if (submitLoading) return
    setSubmitLoading(true)
    try {
      const payload = {
        title: formData.title.trim(),
        category: formData.category,
        cover: coverImage || undefined,
        location: formData.location.trim(),
        date: formData.date,
        time: formData.time,
        description: formData.description.trim(),
        tags: formData.tags,
        timeline: timeline.filter((item) => item.time.trim() && item.content.trim()),
        rules,
        proposalFile: proposalFileUrl || undefined,
        estimatedDuration: formData.estimatedDuration.trim() || undefined,
      }
      const result = await apiClient.createActivityPublish(payload)
      setSubmitHint(`提交成功，已进入审核队列（任务 ${result.reviewTaskId}）`)
    } catch {
      setSubmitHint("提交失败，请稍后重试")
    } finally {
      setSubmitLoading(false)
    }
  }

  const handleSaveDraft = () => {
    const payload = {
      formData,
      coverImage,
      proposalFile,
      proposalFileUrl,
      timeline,
      rules,
      mainOrganizer,
      coOrganizers,
      savedAt: new Date().toISOString(),
    }
    void apiClient.saveActivityDraft(payload)
      .then(() => setSubmitHint("草稿已保存到后端"))
      .catch(() => setSubmitHint("草稿保存失败，请稍后重试"))
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <div className="page-wall-mint min-h-screen pb-24">
      {/* 顶部导航 */}
      <div className={cn("ios-glass sticky top-0 z-40 flex items-center justify-between px-4 py-3 transition-all", scrolled ? "border-b border-white/70 bg-white/80" : "bg-transparent")}>
        <SmartBackButton fallbackHref="/publish" ariaLabel="返回发布页" className="ios-press flex h-10 w-10 items-center justify-center rounded-full bg-white/70 p-0 hover:bg-white/90" />
        <h1 className="absolute left-1/2 -translate-x-1/2 font-semibold text-foreground">
          发布活动
        </h1>
        <button onClick={handleSaveDraft} className="ios-press rounded-full bg-[#0A84FF]/10 px-3 py-1.5 text-sm text-primary">存草稿</button>
      </div>

      <div className="content-rhythm p-4">
        {/* 封面上传 */}
        <div className="ios-glass ios-surface ios-elev-1 mb-6 rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
          <label className="mb-2 block text-sm font-medium text-foreground">
            活动封面 <span className="text-destructive">*</span>
          </label>
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            className="ios-press relative flex aspect-[2/1] w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-white/70 bg-white/70 transition-colors hover:border-primary/60 hover:bg-white"
          >
            {coverImage ? (
              <img src={coverImage} alt="封面" className="h-full w-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Camera className="h-8 w-8" />
                <span className="text-sm">点击上传封面图片</span>
                <span className="text-xs">建议尺寸 800x400</span>
              </div>
            )}
          </button>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="选择活动封面图片"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              if (!file) return
              try {
                const result = await apiClient.uploadImage(file)
                setCoverImage(result.url)
                setSubmitHint("封面已上传到后端")
              } catch {
                setSubmitHint("封面上传失败，请重试")
              }
              event.target.value = ""
            }}
          />
        </div>

        {/* 表单字段 */}
        <div className="ios-glass ios-surface ios-elev-1 space-y-5 rounded-[1.25rem] bg-white/65 p-4 ring-1 ring-black/[0.03]">
          {/* 选择审核组织 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              提交审核组织 <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <button
                onClick={() => setShowOrgDropdown(!showOrgDropdown)}
                className="flex w-full items-center justify-between rounded-lg border border-input bg-background px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted"
              >
                {selectedOrg ? (
                  <div className="flex items-center gap-3">
                    <InitialsAvatar name={selectedOrg.name} size={32} className="h-8 w-8 text-[10px]" />
                    <div>
                      <p className="font-medium">{selectedOrg.name}</p>
                      <p className="text-xs text-muted-foreground">{selectedOrg.description}</p>
                    </div>
                  </div>
                ) : (
                  <span className="text-muted-foreground">请选择审核组织</span>
                )}
                <ChevronDown className={cn(
                  "h-4 w-4 text-muted-foreground transition-transform",
                  showOrgDropdown && "rotate-180"
                )} />
              </button>

              {showOrgDropdown && (
                <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-lg border border-border bg-card py-1 shadow-lg">
                  {organizations.map((org) => (
                    <button
                      key={org.id}
                      onClick={() => {
                        setFormData(prev => ({ ...prev, organizationId: org.id }))
                        setShowOrgDropdown(false)
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted",
                        formData.organizationId === org.id && "bg-primary/5"
                      )}
                    >
                      <InitialsAvatar name={org.name} size={32} className="h-8 w-8 text-[10px]" />
                      <div>
                        <p className="text-sm font-medium">{org.name}</p>
                        <p className="text-xs text-muted-foreground">{org.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 活动标题 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              活动标题 <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="请输入活动标题"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              maxLength={50}
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">
              {formData.title.length}/50
            </p>
          </div>

          {/* 活动分类 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              活动分类 <span className="text-destructive">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {activityCategories.slice(1).map((category) => (
                <button
                  key={category.id}
                  onClick={() => setFormData(prev => ({ ...prev, category: category.id }))}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm transition-colors",
                    formData.category === category.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {/* 活动地点 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              活动地点 <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-10"
                placeholder="请输入活动地点"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
              />
            </div>
          </div>

          {/* 活动时间 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                活动日期 <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="date"
                  className="pl-10"
                  value={formData.date}
                  onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                开始时间 <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="time"
                  className="pl-10"
                  value={formData.time}
                  onChange={(e) => setFormData(prev => ({ ...prev, time: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <EstimatedDurationField
            value={formData.estimatedDuration}
            onChange={(value) => setFormData(prev => ({ ...prev, estimatedDuration: value }))}
          />

          {/* 人数上限 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              人数上限 <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                className="pl-10"
                placeholder="最多可报名人数"
                value={formData.maxParticipants}
                onChange={(e) => setFormData(prev => ({ ...prev, maxParticipants: e.target.value }))}
              />
            </div>
          </div>

          {/* 活动标签 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              活动标签
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-10"
                  placeholder="添加标签（最多5个）"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleAddTag()}
                  maxLength={10}
                />
              </div>
              <Button variant="outline" size="icon" onClick={handleAddTag} title="添加标签" aria-label="添加标签">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {formData.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary"
                  >
                    {tag}
                    <button onClick={() => handleRemoveTag(tag)} title="删除标签" aria-label="删除标签">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 活动介绍 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              活动介绍 <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <textarea
                className="min-h-32 w-full rounded-lg border border-input bg-background px-3 py-2 pl-10 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="请详细描述活动内容、流程、注意事项等..."
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                maxLength={1000}
              />
            </div>
            <p className="mt-1 text-right text-xs text-muted-foreground">
              {formData.description.length}/1000
            </p>
          </div>

          <TimelineEditor
            timeline={timeline}
            onAdd={addTimelineItem}
            onUpdate={updateTimelineItem}
            onRemove={removeTimelineItem}
          />

          <RulesEditor
            rules={rules}
            inputValue={newRule}
            onInputChange={setNewRule}
            onAdd={addRule}
            onRemove={removeRule}
          />

          {/* 分割线 */}
          <div className="h-px bg-border" />

          {/* 主办者信息 */}
          <div>
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground">
              <User className="h-5 w-5 text-primary" />
              主办者信息
            </h3>
            <div className="space-y-4 rounded-xl bg-muted/30 p-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    姓名 <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-10"
                      placeholder="请输入姓名"
                      value={mainOrganizer.name}
                      onChange={(e) => setMainOrganizer(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    学院 <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-10"
                      placeholder="所属学院"
                      value={mainOrganizer.college}
                      onChange={(e) => setMainOrganizer(prev => ({ ...prev, college: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    学号 <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <IdCard className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-10"
                      placeholder="请输入学号"
                      value={mainOrganizer.studentId}
                      onChange={(e) => setMainOrganizer(prev => ({ ...prev, studentId: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    联系方式 <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-10"
                      placeholder="手机号码"
                      value={mainOrganizer.phone}
                      onChange={(e) => setMainOrganizer(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 联合组织者 */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Users className="h-5 w-5 text-primary" />
                联合组织者
                <span className="text-xs font-normal text-muted-foreground">（选填）</span>
              </h3>
              <Button variant="outline" size="sm" onClick={addCoOrganizer}>
                <Plus className="mr-1 h-4 w-4" />
                添加
              </Button>
            </div>

            {coOrganizers.map((co, index) => (
              <div key={index} className="mb-3 rounded-xl bg-muted/30 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    联合组织者 {index + 1}
                  </span>
                  <button
                    onClick={() => removeCoOrganizer(index)}
                    title="删除联合组织者"
                    aria-label="删除联合组织者"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="姓名"
                    value={co.name}
                    onChange={(e) => updateCoOrganizer(index, "name", e.target.value)}
                  />
                  <Input
                    placeholder="学院"
                    value={co.college}
                    onChange={(e) => updateCoOrganizer(index, "college", e.target.value)}
                  />
                  <Input
                    placeholder="学号"
                    value={co.studentId}
                    onChange={(e) => updateCoOrganizer(index, "studentId", e.target.value)}
                  />
                  <Input
                    placeholder="联系方式"
                    value={co.phone}
                    onChange={(e) => updateCoOrganizer(index, "phone", e.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 分割线 */}
          <div className="h-px bg-border" />

          {/* 策划案上传 */}
          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              活动策划案 <span className="text-destructive">*</span>
            </label>
            <p className="mb-3 text-xs text-muted-foreground">
              请上传活动策划案文档，支持 PDF、Word 格式，将随审核申请一并提交给组织
            </p>
            <button
              type="button"
              onClick={() => proposalInputRef.current?.click()}
              className={cn(
                "flex w-full items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border p-6 transition-colors hover:border-primary hover:bg-muted/50",
                proposalFile && "border-primary bg-primary/5"
              )}
            >
              {proposalFile ? (
                <div className="flex items-center gap-3">
                  <FileText className="h-8 w-8 text-primary" />
                  <div className="text-left">
                    <p className="font-medium text-foreground">{proposalFile}</p>
                    <p className="text-xs text-muted-foreground">点击更换文件</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Upload className="h-8 w-8" />
                  <span className="text-sm">点击上传策划案</span>
                  <span className="text-xs">支持 PDF、DOC、DOCX 格式</span>
                </div>
              )}
            </button>
            <input
              ref={proposalInputRef}
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              aria-label="选择活动策划案文件"
              onChange={async (event) => {
                const file = event.target.files?.[0]
                if (!file) return
                try {
                  const result = await apiClient.uploadDocument(file)
                  setProposalFile(file.name)
                  setProposalFileUrl(result.url)
                  setSubmitHint("策划案已上传到后端")
                } catch {
                  setSubmitHint("策划案上传失败，请重试")
                }
                event.target.value = ""
              }}
            />
          </div>
        </div>

        {submitHint && (
          <div className="mt-4 rounded-xl bg-[#0A84FF]/10 px-3 py-2 text-sm text-[#0A84FF]">
            {submitHint}
          </div>
        )}
      </div>

      {/* 底部操作栏 */}
      <div className="ios-glass fixed bottom-0 left-0 right-0 border-t border-white/70 bg-white/80 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setSubmitHint(`预览：${formData.title || "未命名活动"}｜${formData.date || "未选日期"} ${formData.time || ""}`)
            }}
            className="ios-press flex-1 border-white/70 bg-white/75"
          >
            预览
          </Button>
          <Button onClick={() => void handleSubmitAudit()} disabled={submitLoading} className="ios-press flex-1 bg-[#0A84FF] hover:bg-[#007AFF] disabled:opacity-70">
            {submitLoading ? "提交中..." : "提交审核"}
          </Button>
        </div>
      </div>
    </div>
  )
}
