import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class AdminBroadcastMessageDto {
    @IsOptional()
    @IsString()
    userId?: string;

    @IsOptional()
    @IsIn(["system", "registration", "interaction", "review"])
    type?: "system" | "registration" | "interaction" | "review";

    @IsString()
    @MaxLength(40)
    title!: string;

    @IsString()
    @MaxLength(300)
    content!: string;

    @IsOptional()
    @IsString()
    activityId?: string;
}
