import { PrismaClient, ActivityStatus, MessageType, PublishStatus, RegistrationStatus, ReviewTaskStatus, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    await prisma.review.deleteMany();
    await prisma.favorite.deleteMany();
    await prisma.registration.deleteMany();
    await prisma.reviewTask.deleteMany();
    await prisma.publish.deleteMany();
    await prisma.message.deleteMany();
    await prisma.activity.deleteMany();
    await prisma.organization.deleteMany();
    await prisma.user.deleteMany();

    const now = new Date();

    await prisma.user.createMany({
        data: [
            { id: "u-admin", openId: "wx-admin", name: "平台管理员", avatar: "", role: UserRole.super_admin, points: 200 },
            { id: "u-reviewer", openId: "wx-reviewer", name: "审核员", avatar: "", role: UserRole.reviewer, points: 120 },
            { id: "u-org", openId: "wx-org", name: "管理学院志愿队", avatar: "", role: UserRole.org_admin, points: 180 },
            { id: "u-demo", openId: "wx-demo", name: "演示同学", avatar: "", role: UserRole.user, points: 66 }
        ]
    });

    await prisma.organization.createMany({
        data: [
            { id: "org-official", name: "管理学院新闻宣传中心", avatar: "", description: "官方审核组织" },
            { id: "org-volunteer", name: "管理学院志愿队", avatar: "", description: "学生组织" }
        ]
    });

    await prisma.activity.createMany({
        data: [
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
                status: ActivityStatus.published,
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
                status: ActivityStatus.pending,
                createdAt: now
            }
        ]
    });

    await prisma.message.create({
        data: {
            id: "msg-001",
            userId: "u-demo",
            type: MessageType.review,
            title: "活动待审核",
            content: "你提交的活动正在审核中。",
            time: now,
            read: false,
            activityId: "act-002"
        }
    });

    await prisma.publish.create({
        data: {
            id: "pub-001",
            userId: "u-org",
            activityId: "act-002",
            status: PublishStatus.pending,
            submitTime: now
        }
    });

    await prisma.reviewTask.create({
        data: {
            id: "task-001",
            publishId: "pub-001",
            activityId: "act-002",
            submitterId: "u-org",
            submittedToOrganizationId: "org-official",
            status: ReviewTaskStatus.pending,
            createdAt: now,
            updatedAt: now
        }
    });

    await prisma.registration.create({
        data: {
            id: "reg-001",
            activityId: "act-001",
            userId: "u-demo",
            status: RegistrationStatus.approved,
            createdAt: now
        }
    });

    await prisma.favorite.create({
        data: {
            id: "fav-001",
            activityId: "act-001",
            userId: "u-demo",
            createdAt: now
        }
    });

    await prisma.review.create({
        data: {
            id: "rev-001",
            activityId: "act-001",
            userId: "u-demo",
            rating: 5,
            content: "组织非常有序",
            createdAt: now
        }
    });
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (error) => {
        console.error(error);
        await prisma.$disconnect();
        process.exit(1);
    });
