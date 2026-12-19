import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { CurrentUser, CurrentUserPayload } from "../common/decorators/current-user.decorator";
import { Public } from "../common/decorators/public.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { ActivityService } from "./activity.service";
import { CreateReviewDto } from "./dto/create-review.dto";
import { ActivityListQueryDto } from "./dto/activity-list-query.dto";

@Controller("activities")
@UseGuards(JwtAuthGuard)
export class ActivityController {
    constructor(private readonly activityService: ActivityService) { }

    @Public()
    @Get()
    list(@Query() query: ActivityListQueryDto) {
        return this.activityService.list(query);
    }

    @Public()
    @Get("featured")
    featured() {
        return this.activityService.featured();
    }

    @Public()
    @Get("search")
    search(@Query() query: ActivityListQueryDto) {
        return this.activityService.search(query);
    }

    @Public()
    @Get("organizations")
    organizations() {
        return this.activityService.organizations();
    }

    @Get("me/favorites")
    myFavorites(@CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.myFavorites(currentUser.userId);
    }

    @Get("me/registrations")
    myRegistrations(@CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.myRegistrations(currentUser.userId);
    }

    @Public()
    @Get(":id")
    detail(@Param("id") id: string) {
        return this.activityService.detail(id);
    }

    @Public()
    @Get(":id/map")
    map(@Param("id") id: string) {
        return this.activityService.map(id);
    }

    @Get(":id/registration-status")
    registrationStatus(@Param("id") id: string, @CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.registrationStatus(id, currentUser.userId);
    }

    @Post(":id/registrations")
    register(@Param("id") id: string, @CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.register(id, currentUser.userId);
    }

    @Get(":id/favorite-status")
    favoriteStatus(@Param("id") id: string, @CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.favoriteStatus(id, currentUser.userId);
    }

    @Post(":id/favorite")
    favorite(@Param("id") id: string, @CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.favorite(id, currentUser.userId);
    }

    @Delete(":id/favorite")
    unfavorite(@Param("id") id: string, @CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.unfavorite(id, currentUser.userId);
    }

    @Get(":id/review-status")
    reviewStatus(@Param("id") id: string, @CurrentUser() currentUser: CurrentUserPayload) {
        return this.activityService.reviewStatus(id, currentUser.userId);
    }

    @Post(":id/reviews")
    createReview(@Param("id") id: string, @CurrentUser() currentUser: CurrentUserPayload, @Body() dto: CreateReviewDto) {
        return this.activityService.createReview(id, currentUser.userId, dto.rating, dto.content);
    }
}
