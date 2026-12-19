export const activityCategories = [
    { id: "all", name: "全部" },
    { id: "outdoor", name: "户外运动" },
    { id: "business", name: "商业活动" },
    { id: "culture", name: "文化艺术" },
    { id: "parent-child", name: "亲子活动" },
    { id: "fitness", name: "运动健身" },
    { id: "social", name: "社交聚会" },
    { id: "lecture", name: "学术讲座" },
    { id: "volunteer", name: "志愿公益" },
    { id: "music", name: "音乐演出" },
    { id: "club", name: "社团招新" },
    { id: "contest", name: "竞赛活动" },
    { id: "movie", name: "电影放映" },
    { id: "handmade", name: "手作工坊" }
]

export const activityCategoryMap: Record<string, string> = Object.fromEntries(
    activityCategories.filter((item) => item.id !== "all").map((item) => [item.id, item.name])
)

export const schoolZones = [
    { id: "teaching", name: "教学楼区" },
    { id: "student-center", name: "学生活动中心" },
    { id: "dormitory", name: "宿舍区" },
    { id: "sports", name: "体育场馆" },
    { id: "art-center", name: "浪艺场地" },
    { id: "other", name: "其他" }
]
