import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { CurrentUser, CurrentUserPayload } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { ApproveAuditDto } from "./dto/approve-audit.dto";
import { RejectAuditDto } from "./dto/reject-audit.dto";
import { AuditService } from "./audit.service";

@Controller("review")
@UseGuards(JwtAuthGuard)
export class AuditController {
    constructor(private readonly auditService: AuditService) { }

    @Get("tasks")
    tasks(@CurrentUser() user: CurrentUserPayload) {
        return this.auditService.pendingTasks(user.userId);
    }

    @Get("dashboard")
    dashboard(@CurrentUser() user: CurrentUserPayload) {
        return this.auditService.dashboard(user.userId);
    }

    @Post(":taskId/approve")
    approve(
        @Param("taskId") taskId: string,
        @CurrentUser() user: CurrentUserPayload,
        @Body() dto: ApproveAuditDto
    ) {
        return this.auditService.approve(taskId, user.userId, dto.remark);
    }

    @Post(":taskId/reject")
    reject(
        @Param("taskId") taskId: string,
        @CurrentUser() user: CurrentUserPayload,
        @Body() dto: RejectAuditDto
    ) {
        return this.auditService.reject(taskId, user.userId, dto.reason);
    }
}
