import { Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { StoreService } from "../data/store.service";
import { CreateActivityPublishDto } from "./dto/create-activity-publish.dto";
import { CreatePostPublishDto } from "./dto/create-post-publish.dto";

@Injectable()
export class PublishService {
    constructor(private readonly storeService: StoreService) { }

    saveDraft(userId: string, kind: "activity" | "post", title: string, payload: Record<string, unknown>) {
        const now = new Date().toISOString();
        const nextTitle = title.trim() || (kind === "activity" ? "未命名活动" : "未命名图文");
        let draftId = `draft-${Date.now()}`;

        this.storeService.mutate((draft) => {
            draft.publishDrafts = draft.publishDrafts ?? [];
            const existing = draft.publishDrafts.find((item) => item.userId === userId && item.kind === kind);
            if (existing) {
                existing.title = nextTitle;
                existing.payloadJson = JSON.stringify(payload);
                existing.updatedAt = now;
                draftId = existing.id;
                return;
            }

            draft.publishDrafts.push({
                id: draftId,
                userId,
                kind,
                title: nextTitle,
                payloadJson: JSON.stringify(payload),
                submitTime: now,
                updatedAt: now
            });
        });

        return { id: draftId, kind, title: nextTitle, updatedAt: now };
    }

    getDrafts(userId: string, kind?: "activity" | "post") {
        const state = this.storeService.getState();
        return (state.publishDrafts ?? [])
            .filter((item) => item.userId === userId && (!kind || item.kind === kind))
            .slice()
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }

    deleteDraft(userId: string, draftId: string) {
        let removed = false;
        this.storeService.mutate((draft) => {
            const before = draft.publishDrafts?.length ?? 0;
            draft.publishDrafts = (draft.publishDrafts ?? []).filter((item) => !(item.id === draftId && item.userId === userId));
            removed = (draft.publishDrafts?.length ?? 0) !== before;
        });

        if (!removed) {
            throw new NotFoundException("草稿不存在");
        }

        return { success: true, draftId };
    }

    createActivityPublish(userId: string, dto: CreateActivityPublishDto) {
        const activityId = `act-${Date.now()}`;
        const publishId = `pub-${Date.now()}`;
        const taskId = `task-${Date.now()}`;
        const now = new Date().toISOString();

        this.storeService.mutate((draft) => {
            const orgId = draft.organizations[0]?.id ?? "org-official";
            draft.activities.push({
                id: activityId,
                title: dto.title,
                cover: dto.cover ?? "/pic/extracted/posters/A001.png",
                proposalFile: dto.proposalFile,
                category: dto.category,
                location: dto.location,
                latitude: 30.5,
                longitude: 114.4,
                date: dto.date,
                time: dto.time,
                participants: 0,
                maxParticipants: 100,
                organizerId: userId,
                organizationId: orgId,
                tags: dto.tags ?? [],
                description: dto.description,
                estimatedDuration: dto.estimatedDuration,
                timeline: dto.timeline,
                rules: dto.rules,
                status: "pending",
                createdAt: now
            });

            draft.publishes.push({
                id: publishId,
                userId,
                activityId,
                status: "pending",
                submitTime: now
            });

            draft.reviewTasks.push({
                id: taskId,
                publishId,
                activityId,
                submitterId: userId,
                submittedToOrganizationId: orgId,
                status: "pending",
                createdAt: now,
                updatedAt: now
            });

            draft.publishDrafts = (draft.publishDrafts ?? []).filter((item) => !(item.userId === userId && item.kind === "activity"));
        });

        return { publishId, activityId, reviewTaskId: taskId, status: "pending" };
    }

    createPostPublish(userId: string, dto: CreatePostPublishDto) {
        const publish = {
            id: randomUUID(),
            userId,
            ...dto,
            status: "published" as const,
            submitTime: new Date().toISOString()
        };

        this.storeService.mutate((draft) => {
            draft.publishDrafts = (draft.publishDrafts ?? []).filter((item) => !(item.userId === userId && item.kind === "post"));
        });

        return publish;
    }

    history(userId: string) {
        const state = this.storeService.getState();
        return state.publishes.filter((item) => item.userId === userId).sort((a, b) => b.submitTime.localeCompare(a.submitTime));
    }

    detail(id: string) {
        const state = this.storeService.getState();
        const publish = state.publishes.find((item) => item.id === id);
        if (!publish) {
            throw new NotFoundException("Publish record not found");
        }
        return publish;
    }
}
