import { Controller, Delete, Get, Param, Put, Query, UseGuards } from "@nestjs/common";
import { CurrentUser, CurrentUserPayload } from "../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { MessageListQueryDto } from "./dto/message-list-query.dto";
import { MessageService } from "./message.service";

@Controller("messages")
@UseGuards(JwtAuthGuard)
export class MessageController {
    constructor(private readonly messageService: MessageService) { }

    @Get()
    list(@CurrentUser() user: CurrentUserPayload, @Query() query: MessageListQueryDto) {
        return this.messageService.list(user.userId, query);
    }

    @Get(":id")
    detail(@CurrentUser() user: CurrentUserPayload, @Param("id") id: string) {
        return this.messageService.detail(user.userId, id);
    }

    @Put(":id/read")
    read(@CurrentUser() user: CurrentUserPayload, @Param("id") id: string) {
        return this.messageService.read(user.userId, id);
    }

    @Put("read-all")
    readAll(@CurrentUser() user: CurrentUserPayload) {
        return this.messageService.readAll(user.userId);
    }

    @Delete(":id")
    remove(@CurrentUser() user: CurrentUserPayload, @Param("id") id: string) {
        return this.messageService.remove(user.userId, id);
    }
}
