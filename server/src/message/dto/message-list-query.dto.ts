import { IsIn, IsOptional } from "class-validator";

export class MessageListQueryDto {
    @IsOptional()
    @IsIn(["system", "registration", "interaction", "review"])
    type?: "system" | "registration" | "interaction" | "review";

    @IsOptional()
    unreadOnly?: boolean;
}
