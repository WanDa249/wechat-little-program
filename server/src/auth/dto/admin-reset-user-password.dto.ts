import { IsOptional, IsString, MinLength } from "class-validator";

export class AdminResetUserPasswordDto {
    @IsOptional()
    @IsString()
    @MinLength(6)
    password?: string;
}
