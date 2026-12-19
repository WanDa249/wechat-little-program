import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUser, CurrentUserPayload } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CreateActivityPublishDto } from "./dto/create-activity-publish.dto";
import { CreatePostPublishDto } from "./dto/create-post-publish.dto";
import { PublishService } from "./publish.service";

@Controller("publish")
@UseGuards(JwtAuthGuard)
export class PublishController {
    constructor(private readonly publishService: PublishService) { }

    @Post("activities")
    createActivity(@CurrentUser() user: CurrentUserPayload, @Body() dto: CreateActivityPublishDto) {
        return this.publishService.createActivityPublish(user.userId, dto);
    }

    @Post("drafts/activity")
    saveActivityDraft(@CurrentUser() user: CurrentUserPayload, @Body() dto: Record<string, unknown>) {
        return this.publishService.saveDraft(user.userId, "activity", String(dto.title ?? ""), dto);
    }

    @Post("drafts/post")
    savePostDraft(@CurrentUser() user: CurrentUserPayload, @Body() dto: Record<string, unknown>) {
        return this.publishService.saveDraft(user.userId, "post", String(dto.title ?? ""), dto);
    }

    @Get("drafts")
    drafts(@CurrentUser() user: CurrentUserPayload, @Query("kind") kind?: "activity" | "post") {
        return this.publishService.getDrafts(user.userId, kind);
    }

    @Delete("drafts/:id")
    deleteDraft(@CurrentUser() user: CurrentUserPayload, @Param("id") id: string) {
        return this.publishService.deleteDraft(user.userId, id);
    }

    @Post("posts")
    createPost(@CurrentUser() user: CurrentUserPayload, @Body() dto: CreatePostPublishDto) {
        return this.publishService.createPostPublish(user.userId, dto);
    }

    @Get("history")
    history(@CurrentUser() user: CurrentUserPayload) {
        return this.publishService.history(user.userId);
    }

    @Get(":id")
    detail(@Param("id") id: string) {
        return this.publishService.detail(id);
    }
}
