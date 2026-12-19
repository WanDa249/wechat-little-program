import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { StoreService } from "../data/store.service";
import { ActivityListQueryDto } from "./dto/activity-list-query.dto";

@Injectable()
export class ActivityService {
    constructor(private readonly storeService: StoreService) { }

    list(query: ActivityListQueryDto) {
        const state = this.storeService.getState();
        let records = state.activities.filter((item) => item.status === "published");

        if (query.category) {
            records = records.filter((item) => item.category === query.category);
        }

        if (query.keyword) {
            const keyword = query.keyword.toLowerCase();
            records = records.filter((item) =>
                [item.title, item.description, item.location, item.category].join(" ").toLowerCase().includes(keyword)
            );
        }

        if (query.sortBy === "time") {
            records = [...records].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
        }

        const page = query.page ?? 1;
        const pageSize = query.pageSize ?? 10;
        const total = records.length;
        const start = (page - 1) * pageSize;
        const paged = this.enrichMany(records.slice(start, start + pageSize), state);

        return { list: paged, page, pageSize, total };
    }

    featured() {
        const state = this.storeService.getState();
        const items = state.activities
            .filter((item) => item.status === "published")
            .slice(0, 5);
        return this.enrichMany(items, state);
    }

    search(query: ActivityListQueryDto) {
        return this.list(query);
    }

    organizations() {
        const state = this.storeService.getState();
        return state.organizations;
    }

    detail(id: string) {
        return this.enrich(id);
    }

    map(id: string) {
        const detail = this.enrich(id);
        return {
            id: detail.id,
            title: detail.title,
            latitude: detail.latitude,
            longitude: detail.longitude,
            location: detail.location
        };
    }

    registrationStatus(id: string, userId: string) {
        const state = this.storeService.getState();
        const record = state.registrations.find((item) => item.activityId === id && item.userId === userId);
        return { activityId: id, status: record?.status ?? "not_registered" };
    }

    register(id: string, userId: string) {
        const state = this.storeService.getState();
        const activity = state.activities.find((item) => item.id === id);
        if (!activity) {
            throw new NotFoundException("Activity not found");
        }

        const exists = state.registrations.find((item) => item.activityId === id && item.userId === userId && item.status !== "cancelled");
        if (exists) {
            return { activityId: id, status: exists.status, message: "already_registered" };
        }

        if (activity.maxParticipants > 0 && activity.participants >= activity.maxParticipants) {
            throw new BadRequestException("活动名额已满");
        }

        this.storeService.mutate((draft) => {
            const target = draft.activities.find((item) => item.id === id);
            if (!target) {
                throw new NotFoundException("Activity not found");
            }
            if (target.maxParticipants > 0 && target.participants >= target.maxParticipants) {
                throw new BadRequestException("活动名额已满");
            }

            draft.registrations.push({
                id: `reg-${Date.now()}`,
                activityId: id,
                userId,
                status: "approved",
                createdAt: new Date().toISOString()
            });
            target.participants += 1;
        });

        return { activityId: id, status: "approved" };
    }

    favoriteStatus(id: string, userId: string) {
        const state = this.storeService.getState();
        const exists = state.favorites.some((item) => item.activityId === id && item.userId === userId);
        return { activityId: id, isFavorite: exists };
    }

    favorite(id: string, userId: string) {
        this.storeService.mutate((draft) => {
            const exists = draft.favorites.some((item) => item.activityId === id && item.userId === userId);
            if (!exists) {
                draft.favorites.push({ id: `fav-${Date.now()}`, activityId: id, userId, createdAt: new Date().toISOString() });
            }
        });
        return { activityId: id, isFavorite: true };
    }

    unfavorite(id: string, userId: string) {
        this.storeService.mutate((draft) => {
            draft.favorites = draft.favorites.filter((item) => !(item.activityId === id && item.userId === userId));
        });
        return { activityId: id, isFavorite: false };
    }

    reviewStatus(id: string, userId: string) {
        const state = this.storeService.getState();
        const reviewed = state.reviews.some((item) => item.activityId === id && item.userId === userId);
        return { activityId: id, reviewed };
    }

    createReview(id: string, userId: string, rating: number, content: string) {
        const state = this.storeService.getState();
        const activity = state.activities.find((item) => item.id === id);
        if (!activity) {
            throw new NotFoundException("Activity not found");
        }

        const cleanContent = content.trim();
        if (!cleanContent) {
            throw new BadRequestException("Review content is required");
        }

        const existing = state.reviews.find((item) => item.activityId === id && item.userId === userId);
        if (existing) {
            return {
                activityId: id,
                review: {
                    id: existing.id,
                    rating: existing.rating,
                    content: existing.content,
                    createdAt: existing.createdAt
                },
                duplicated: true
            };
        }

        const createdAt = new Date().toISOString();
        const reviewId = `rev-${Date.now()}`;

        this.storeService.mutate((draft) => {
            draft.reviews.push({
                id: reviewId,
                activityId: id,
                userId,
                rating,
                content: cleanContent,
                createdAt
            });
        });

        return {
            activityId: id,
            review: {
                id: reviewId,
                rating,
                content: cleanContent,
                createdAt
            },
            duplicated: false
        };
    }

    myFavorites(userId: string) {
        const state = this.storeService.getState();
        const activityMap = new Map(state.activities.map((item) => [item.id, item]));
        const favorites = state.favorites
            .filter((item) => item.userId === userId)
            .map((item) => activityMap.get(item.activityId))
            .filter((item): item is NonNullable<typeof item> => Boolean(item));

        return this.enrichMany(favorites, state);
    }

    myRegistrations(userId: string) {
        const state = this.storeService.getState();
        const regs = state.registrations
            .filter((item) => item.userId === userId && item.status !== "cancelled")
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        const activityMap = new Map(state.activities.map((item) => [item.id, item]));
        const enrichedById = new Map(
            this.enrichMany(
                regs
                    .map((item) => activityMap.get(item.activityId))
                    .filter((item): item is NonNullable<typeof item> => Boolean(item)),
                state
            ).map((item) => [item.id, item])
        );

        return regs
            .filter((item) => enrichedById.has(item.activityId))
            .map((item) => ({
                ...item,
                activity: enrichedById.get(item.activityId)!
            }));
    }

    private enrich(id: string) {
        const state = this.storeService.getState();
        const activity = state.activities.find((item) => item.id === id);
        if (!activity) {
            throw new NotFoundException("Activity not found");
        }
        return this.enrichMany([activity], state)[0];
    }

    private enrichMany(
        activities: ReturnType<StoreService["getState"]>["activities"],
        state: ReturnType<StoreService["getState"]>
    ) {
        if (activities.length === 0) return [];

        const userMap = new Map(state.users.map((item) => [item.id, item]));
        const orgMap = new Map(state.organizations.map((item) => [item.id, item]));
        const activityIds = new Set(activities.map((item) => item.id));
        const reviewsByActivity = new Map<string, Array<{
            id: string;
            userName: string;
            userAvatar: string;
            rating: number;
            content: string;
            time: string;
        }>>();

        for (const review of state.reviews) {
            if (!activityIds.has(review.activityId)) continue;
            const user = userMap.get(review.userId);
            const bucket = reviewsByActivity.get(review.activityId) ?? [];
            bucket.push({
                id: review.id,
                userName: user?.name ?? "匿名",
                userAvatar: user?.avatar ?? "",
                rating: review.rating,
                content: review.content,
                time: review.createdAt
            });
            reviewsByActivity.set(review.activityId, bucket);
        }

        return activities.map((activity) => {
            const organizer = userMap.get(activity.organizerId);
            const organization = orgMap.get(activity.organizationId);
            return {
                ...activity,
                organizer: {
                    id: organizer?.id ?? "",
                    name: organizer?.name ?? "未知发起人",
                    avatar: organizer?.avatar ?? ""
                },
                organization,
                reviews: reviewsByActivity.get(activity.id) ?? []
            };
        });
    }
}
