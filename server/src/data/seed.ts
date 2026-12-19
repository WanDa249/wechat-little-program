import { ActivityRecord, AppStore, OrganizationRecord, UserRecord } from "./types";
import { createHash } from "node:crypto";

const now = new Date().toISOString();
const DEFAULT_PASSWORD_HASH = createHash("sha256").update("123456").digest("hex");
const OFFICIAL_PASSWORD_HASH = createHash("sha256").update("000000").digest("hex");
const CAMPUS_LAT = 30.5154;
const CAMPUS_LNG = 114.4189;

const CORE_USERS: UserRecord[] = [
    {
        id: "u-admin",
        openId: "wx-admin",
        account: "Ecan",
        passwordHash: DEFAULT_PASSWORD_HASH,
        name: "平台管理员",
        avatar: "",
        role: "super_admin",
        points: 200,
        level: 1,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    },
    {
        id: "u-reviewer",
        openId: "wx-reviewer",
        account: "reviewer",
        passwordHash: DEFAULT_PASSWORD_HASH,
        name: "审核员",
        avatar: "",
        role: "reviewer",
        points: 120,
        level: 1,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    },
    {
        id: "u-org",
        openId: "wx-org",
        account: "official_hust",
        passwordHash: DEFAULT_PASSWORD_HASH,
        name: "管理学院新闻宣传中心",
        avatar: "/pic/extracted/posters/A001.png",
        role: "org_admin",
        points: 4860,
        level: 5,
        bio: "热爱校园活动，喜欢记录每一次相遇。",
        tagline: "户外｜摄影｜社交",
        followers: 156,
        following: 89,
        followingOrganizationIds: ["org-official", "org-volunteer"]
    },
    {
        id: "u-demo",
        openId: "wx-demo",
        account: "student001",
        passwordHash: DEFAULT_PASSWORD_HASH,
        name: "演示同学",
        avatar: "",
        role: "user",
        points: 66,
        level: 1,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    }
];

const CORE_ORGANIZATIONS: OrganizationRecord[] = [
    { id: "org-official", name: "管理学院新闻宣传中心", avatar: "", description: "官方审核组织" },
    { id: "org-volunteer", name: "管理学院志愿队", avatar: "", description: "学生组织" }
];

const REAL_ACTIVITY_USERS: UserRecord[] = [
    {
        id: "u-real-news",
        openId: "wx-real-news",
        account: "real_news",
        passwordHash: OFFICIAL_PASSWORD_HASH,
        name: "华中科技大学新闻学院",
        avatar: "",
        role: "org_admin",
        points: 680,
        level: 2,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    },
    {
        id: "u-real-ideal",
        openId: "wx-real-ideal",
        account: "real_ideal",
        passwordHash: OFFICIAL_PASSWORD_HASH,
        name: "华中大理想青年",
        avatar: "",
        role: "org_admin",
        points: 720,
        level: 2,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    },
    {
        id: "u-real-ai",
        openId: "wx-real-ai",
        account: "real_ai",
        passwordHash: OFFICIAL_PASSWORD_HASH,
        name: "HUST人工智能与自动化学院",
        avatar: "",
        role: "org_admin",
        points: 640,
        level: 2,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    },
    {
        id: "u-real-union",
        openId: "wx-real-union",
        account: "real_union",
        passwordHash: OFFICIAL_PASSWORD_HASH,
        name: "华中科技大学学生会",
        avatar: "",
        role: "org_admin",
        points: 650,
        level: 2,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    },
    {
        id: "u-real-admission",
        openId: "wx-real-admission",
        account: "real_admission",
        passwordHash: OFFICIAL_PASSWORD_HASH,
        name: "华中科技大学招生办公室",
        avatar: "",
        role: "org_admin",
        points: 660,
        level: 2,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    },
    {
        id: "u-real-aesthetic",
        openId: "wx-real-aesthetic",
        account: "real_aesthetic",
        passwordHash: OFFICIAL_PASSWORD_HASH,
        name: "华中大美育",
        avatar: "",
        role: "org_admin",
        points: 630,
        level: 2,
        bio: "",
        tagline: "",
        followers: 0,
        following: 0,
        followingOrganizationIds: []
    }
];

const REAL_ACTIVITY_ORGANIZATIONS: OrganizationRecord[] = [
    { id: "org-real-news", name: "华中科技大学新闻学院", avatar: "", description: "官方账号" },
    { id: "org-real-ideal", name: "华中大理想青年", avatar: "", description: "官方账号" },
    { id: "org-real-ai", name: "HUST人工智能与自动化学院", avatar: "", description: "官方账号" },
    { id: "org-real-union", name: "华中科技大学学生会", avatar: "", description: "官方账号" },
    { id: "org-real-admission", name: "华中科技大学招生办公室", avatar: "", description: "官方账号" },
    { id: "org-real-aesthetic", name: "华中大美育", avatar: "", description: "官方账号" }
];

const createRealActivities = (createdAt: string): ActivityRecord[] => [
    {
        id: "real-A001",
        title: "“笔”下生花 “记”微成著 “我最心仪的笔记”评选大赛暨21天笔记打卡挑战启动",
        cover: "/pic/extracted/posters/A001.png",
        category: "学术讲座",
        location: "地点待定",
        latitude: CAMPUS_LAT,
        longitude: CAMPUS_LNG,
        date: "2026-04-05",
        time: "09:00",
        participants: 0,
        maxParticipants: 80,
        organizerId: "u-real-news",
        organizationId: "org-real-news",
        tags: ["学术讲座", "笔记"],
        description: "华中科技大学新闻学院发起的笔记评选与21天打卡活动。",
        status: "published",
        createdAt
    },
    {
        id: "real-A002",
        title: "青春逐梦，亮剑争锋：第十四届“求是杯”复赛邀你见证",
        cover: "/pic/extracted/posters/A002.png",
        category: "竞赛活动",
        location: "华中科技大学游泳馆三楼",
        latitude: 30.5226,
        longitude: 114.4156,
        date: "2026-04-06",
        time: "09:00",
        participants: 0,
        maxParticipants: 200,
        organizerId: "u-real-ideal",
        organizationId: "org-real-ideal",
        tags: ["竞赛", "求是杯"],
        description: "华中大理想青年发布的第十四届求是杯复赛活动。",
        status: "published",
        createdAt
    },
    {
        id: "real-A003",
        title: "全院师生看过来！“智启新厦·影绘宏图”摄影大赛正式启动",
        cover: "/pic/extracted/posters/A003.png",
        category: "文化艺术",
        location: "地点待定",
        latitude: CAMPUS_LAT,
        longitude: CAMPUS_LNG,
        date: "2026-04-04",
        time: "09:00",
        participants: 0,
        maxParticipants: 120,
        organizerId: "u-real-ai",
        organizationId: "org-real-ai",
        tags: ["摄影", "文化艺术"],
        description: "HUST人工智能与自动化学院发起的摄影大赛。",
        status: "published",
        createdAt
    },
    {
        id: "real-A004",
        title: "校园文化节丨校园十大歌手初赛来袭：声跃山海，音你而来",
        cover: "/pic/extracted/posters/A004.png",
        category: "音乐演出",
        location: "韵苑活动中心多功能展演厅",
        latitude: 30.5187,
        longitude: 114.4249,
        date: "2026-03-29",
        time: "14:00",
        participants: 0,
        maxParticipants: 160,
        organizerId: "u-real-union",
        organizationId: "org-real-union",
        tags: ["音乐", "校园文化节"],
        description: "华中科技大学学生会发布的校园十大歌手初赛活动。",
        status: "published",
        createdAt
    },
    {
        id: "real-A005",
        title: "玉兰花开时，来华科大共赴一场春天的文化雅集",
        cover: "/pic/extracted/posters/A005.png",
        category: "文化艺术",
        location: "东九",
        latitude: 30.5191,
        longitude: 114.4302,
        date: "2026-03-25",
        time: "10:00",
        participants: 0,
        maxParticipants: 120,
        organizerId: "u-real-admission",
        organizationId: "org-real-admission",
        tags: ["文化雅集", "校园活动"],
        description: "华中科技大学招生办公室发布的春季文化雅集。",
        status: "published",
        createdAt
    },
    {
        id: "real-A006",
        title: "预告 华科大戏剧团春季小剧场《无所顾忌》邀请函",
        cover: "/pic/extracted/posters/A006.png",
        category: "文化艺术",
        location: "东十二F302",
        latitude: 30.5208,
        longitude: 114.4316,
        date: "2026-04-10",
        time: "14:00",
        participants: 0,
        maxParticipants: 100,
        organizerId: "u-real-aesthetic",
        organizationId: "org-real-aesthetic",
        tags: ["戏剧", "小剧场"],
        description: "华中大美育发布的春季戏剧团小剧场活动。",
        status: "published",
        createdAt
    },
    {
        id: "real-A007",
        title: "预告 周末音乐会第5期——长笛浪漫之夜",
        cover: "/pic/extracted/posters/A007.png",
        category: "音乐演出",
        location: "东十二F302音乐智慧教室",
        latitude: 30.5208,
        longitude: 114.4316,
        date: "2026-04-12",
        time: "19:30",
        participants: 0,
        maxParticipants: 120,
        organizerId: "u-real-aesthetic",
        organizationId: "org-real-aesthetic",
        tags: ["音乐会", "长笛"],
        description: "华中大美育发布的周末音乐会活动。",
        status: "published",
        createdAt
    },
    {
        id: "real-A008",
        title: "云端连山海，支教暖童心！“森林云支教”志愿服务团队成员招募中",
        cover: "/pic/extracted/posters/A008.png",
        category: "志愿公益",
        location: "线上活动",
        latitude: CAMPUS_LAT,
        longitude: CAMPUS_LNG,
        date: "2026-03-26",
        time: "12:00",
        participants: 0,
        maxParticipants: 200,
        organizerId: "u-real-ideal",
        organizationId: "org-real-ideal",
        tags: ["支教", "志愿"],
        description: "华中大理想青年发布的森林云支教招募活动。",
        status: "published",
        createdAt
    }
];

export const seedStore = (): AppStore => ({
    users: [...CORE_USERS, ...REAL_ACTIVITY_USERS],
    organizations: [...CORE_ORGANIZATIONS, ...REAL_ACTIVITY_ORGANIZATIONS],
    activities: [
        ...createRealActivities(now),
        {
            id: "act-001",
            title: "校园环保志愿行动",
            cover: "/pic/extracted/posters/A001.png",
            category: "志愿公益",
            location: "主校区图书馆门口",
            latitude: 30.5,
            longitude: 114.4,
            date: "2026-04-20",
            time: "09:00",
            participants: 12,
            maxParticipants: 50,
            organizerId: "u-org",
            organizationId: "org-volunteer",
            tags: ["志愿", "环保"],
            description: "清洁校园公共区域，开展垃圾分类宣讲。",
            estimatedDuration: "2小时",
            timeline: [
                { time: "09:00", content: "集合签到" },
                { time: "09:15", content: "任务分组与物资领取" },
                { time: "10:30", content: "集中回收与总结" }
            ],
            rules: ["请穿舒适运动鞋", "活动前10分钟签到"],
            status: "published",
            createdAt: now
        },
        {
            id: "act-002",
            title: "社区助老数字课堂",
            cover: "/pic/extracted/posters/A002.png",
            category: "志愿公益",
            location: "南门社区活动室",
            latitude: 30.52,
            longitude: 114.39,
            date: "2026-04-22",
            time: "14:00",
            participants: 5,
            maxParticipants: 20,
            organizerId: "u-org",
            organizationId: "org-volunteer",
            tags: ["助老", "数字素养"],
            description: "帮助社区老人掌握手机支付与挂号流程。",
            estimatedDuration: "3小时",
            timeline: [{ time: "14:00", content: "课程开始" }],
            rules: ["保持耐心", "课堂中禁止推销"],
            status: "pending",
            createdAt: now
        }
    ],
    messages: [
        {
            id: "msg-001",
            userId: "u-demo",
            type: "review",
            title: "活动待审核",
            content: "你提交的活动正在审核中。",
            time: now,
            read: false,
            activityId: "act-002"
        }
    ],
    publishes: [
        { id: "pub-001", userId: "u-org", activityId: "act-002", status: "pending", submitTime: now }
    ],
    publishDrafts: [],
    reviewTasks: [
        {
            id: "task-001",
            publishId: "pub-001",
            activityId: "act-002",
            submitterId: "u-org",
            submittedToOrganizationId: "org-official",
            status: "pending",
            createdAt: now,
            updatedAt: now
        }
    ],
    registrations: [
        { id: "reg-001", activityId: "act-001", userId: "u-demo", status: "approved", createdAt: now }
    ],
    favorites: [{ id: "fav-001", activityId: "act-001", userId: "u-demo", createdAt: now }],
    reviews: [
        { id: "rev-001", activityId: "act-001", userId: "u-demo", rating: 5, content: "组织非常有序", createdAt: now }
    ],
    profileChangeRequests: []
});

const mergeUniqueById = <T extends { id: string }>(existing: T[], baseline: T[]): T[] => {
    const merged = [...existing];
    const seen = new Set(existing.map((item) => item.id));
    for (const item of baseline) {
        if (!seen.has(item.id)) {
            merged.push(item);
            seen.add(item.id);
        }
    }
    return merged;
};

export const mergeRealActivityBaseline = (store: AppStore): AppStore => {
    const next = JSON.parse(JSON.stringify(store)) as AppStore;
    const baselineActivities = createRealActivities(new Date().toISOString());

    next.users = mergeUniqueById(next.users ?? [], [...CORE_USERS, ...REAL_ACTIVITY_USERS]);
    next.organizations = mergeUniqueById(next.organizations ?? [], [...CORE_ORGANIZATIONS, ...REAL_ACTIVITY_ORGANIZATIONS]);

    const existingActivityIds = new Set((next.activities ?? []).map((item) => item.id));
    const missingActivities = baselineActivities.filter((item) => !existingActivityIds.has(item.id));
    next.activities = [...missingActivities, ...(next.activities ?? [])];

    const debugActivityIds = new Set(
        next.activities
            .filter((item) => item.title.startsWith("联调活动") || item.tags.includes("联调") || item.description.includes("联调用活动"))
            .map((item) => item.id)
    );

    if (debugActivityIds.size > 0) {
        next.activities = next.activities.filter((item) => !debugActivityIds.has(item.id));
        next.publishes = (next.publishes ?? []).filter((item) => !debugActivityIds.has(item.activityId));
        next.reviewTasks = (next.reviewTasks ?? []).filter((item) => !debugActivityIds.has(item.activityId));
        next.registrations = (next.registrations ?? []).filter((item) => !debugActivityIds.has(item.activityId));
        next.favorites = (next.favorites ?? []).filter((item) => !debugActivityIds.has(item.activityId));
        next.reviews = (next.reviews ?? []).filter((item) => !debugActivityIds.has(item.activityId));
        next.messages = (next.messages ?? []).filter((item) => !item.activityId || !debugActivityIds.has(item.activityId));
    }

    const officialAccountMap = new Map(REAL_ACTIVITY_USERS.map((user) => [user.id, user]));
    next.users = next.users.map((user) => {
        const official = officialAccountMap.get(user.id);
        if (!official) {
            return user;
        }
        return {
            ...user,
            account: official.account,
            passwordHash: OFFICIAL_PASSWORD_HASH,
            role: "org_admin"
        };
    });

    next.messages = next.messages ?? [];
    next.publishes = next.publishes ?? [];
    next.reviewTasks = next.reviewTasks ?? [];
    next.registrations = next.registrations ?? [];
    next.favorites = next.favorites ?? [];
    next.reviews = next.reviews ?? [];
    next.profileChangeRequests = next.profileChangeRequests ?? [];

    return next;
};
