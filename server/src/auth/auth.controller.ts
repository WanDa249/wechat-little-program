import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { CurrentUser, CurrentUserPayload } from "../common/decorators/current-user.decorator";
import { Public } from "../common/decorators/public.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { AuthService } from "./auth.service";
import { AccountLoginDto } from "./dto/account-login.dto";
import { AccountRegisterDto } from "./dto/account-register.dto";
import { AdminBroadcastMessageDto } from "./dto/admin-broadcast-message.dto";
import { AdminResetUserPasswordDto } from "./dto/admin-reset-user-password.dto";
import { AdminUpdateActivityDto } from "./dto/admin-update-activity.dto";
import { AdminUpdateUserDto } from "./dto/admin-update-user.dto";
import { CreateSupportTicketDto } from "./dto/create-support-ticket.dto";
import { LogoutDto } from "./dto/logout.dto";
import { ProfileUpdateDto } from "./dto/profile-update.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RedeemRewardDto } from "./dto/redeem-reward.dto";
import { ReviewProfileChangeDto } from "./dto/review-profile-change.dto";
import { WechatLoginDto } from "./dto/wechat-login.dto";

@Controller("auth")
@UseGuards(JwtAuthGuard)
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Public()
    @Post("login/wechat")
    loginWechat(@Body() dto: WechatLoginDto) {
        return this.authService.loginWithWechat(dto);
    }

    @Public()
    @Post("register/account")
    registerAccount(@Body() dto: AccountRegisterDto) {
        return this.authService.registerWithAccount(dto);
    }

    @Public()
    @Post("login/account")
    loginAccount(@Body() dto: AccountLoginDto) {
        return this.authService.loginWithAccount(dto);
    }

    @Public()
    @Post("refresh")
    refresh(@Body() dto: RefreshTokenDto) {
        return this.authService.refreshToken(dto.refreshToken);
    }

    @Post("logout")
    logout(@Body() dto?: LogoutDto) {
        return this.authService.logout(dto?.refreshToken);
    }

    @Get("me")
    me(@CurrentUser() currentUser: CurrentUserPayload) {
        return this.authService.getMe(currentUser.userId);
    }

    @Patch("me/profile")
    updateProfile(@CurrentUser() currentUser: CurrentUserPayload, @Body() dto: ProfileUpdateDto) {
        return this.authService.updateProfile(currentUser.userId, dto);
    }

    @Get("me/profile-change-requests")
    myProfileChangeRequests(@CurrentUser() currentUser: CurrentUserPayload) {
        return this.authService.getMyProfileChangeRequests(currentUser.userId);
    }

    @Get("admin/profile-change-requests")
    adminProfileChangeRequests(@CurrentUser() currentUser: CurrentUserPayload) {
        return this.authService.getAdminProfileChangeRequests(currentUser.userId);
    }

    @Get("admin/snapshot")
    adminSnapshot(@CurrentUser() currentUser: CurrentUserPayload) {
        return this.authService.getAdminSnapshot(currentUser.userId);
    }

    @Patch("admin/users/:id")
    adminUpdateUser(
        @CurrentUser() currentUser: CurrentUserPayload,
        @Param("id") id: string,
        @Body() dto: AdminUpdateUserDto
    ) {
        return this.authService.adminUpdateUser(currentUser.userId, id, dto);
    }

    @Post("admin/users/:id/reset-password")
    adminResetUserPassword(
        @CurrentUser() currentUser: CurrentUserPayload,
        @Param("id") id: string,
        @Body() dto: AdminResetUserPasswordDto
    ) {
        return this.authService.adminResetUserPassword(currentUser.userId, id, dto.password);
    }

    @Delete("admin/users/:id")
    adminDeleteUser(@CurrentUser() currentUser: CurrentUserPayload, @Param("id") id: string) {
        return this.authService.adminDeleteUser(currentUser.userId, id);
    }

    @Patch("admin/activities/:id")
    adminUpdateActivity(
        @CurrentUser() currentUser: CurrentUserPayload,
        @Param("id") id: string,
        @Body() dto: AdminUpdateActivityDto
    ) {
        return this.authService.adminUpdateActivity(currentUser.userId, id, dto);
    }

    @Delete("admin/activities/:id")
    adminDeleteActivity(@CurrentUser() currentUser: CurrentUserPayload, @Param("id") id: string) {
        return this.authService.adminDeleteActivity(currentUser.userId, id);
    }

    @Delete("admin/messages/:id")
    adminDeleteMessage(@CurrentUser() currentUser: CurrentUserPayload, @Param("id") id: string) {
        return this.authService.adminDeleteMessage(currentUser.userId, id);
    }

    @Post("admin/messages/broadcast")
    adminBroadcastMessage(@CurrentUser() currentUser: CurrentUserPayload, @Body() dto: AdminBroadcastMessageDto) {
        return this.authService.adminBroadcastMessage(currentUser.userId, dto);
    }

    @Post("admin/profile-change-requests/:id/review")
    reviewProfileChangeRequest(
        @CurrentUser() currentUser: CurrentUserPayload,
        @Param("id") id: string,
        @Body() dto: ReviewProfileChangeDto
    ) {
        return this.authService.reviewProfileChangeRequest(currentUser.userId, id, dto.approved, dto.reason);
    }

    @Post("me/follow-organizations/:organizationId")
    followOrganization(@CurrentUser() currentUser: CurrentUserPayload, @Param("organizationId") organizationId: string) {
        return this.authService.followOrganization(currentUser.userId, organizationId);
    }

    @Delete("me/follow-organizations/:organizationId")
    unfollowOrganization(@CurrentUser() currentUser: CurrentUserPayload, @Param("organizationId") organizationId: string) {
        return this.authService.unfollowOrganization(currentUser.userId, organizationId);
    }

    @Post("me/redeem-reward")
    redeemReward(@CurrentUser() currentUser: CurrentUserPayload, @Body() dto: RedeemRewardDto) {
        return this.authService.redeemReward(currentUser.userId, dto.rewardId, dto.rewardName, dto.cost);
    }

    @Post("me/support-tickets")
    createSupportTicket(@CurrentUser() currentUser: CurrentUserPayload, @Body() dto: CreateSupportTicketDto) {
        return this.authService.createSupportTicket(currentUser.userId, dto.category, dto.content);
    }

    @Get("growth-rules")
    growthRules() {
        return this.authService.getGrowthRules();
    }
}
