import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";

export class ReviewProfileChangeDto {
    @IsBoolean()
    approved!: boolean;

    @IsOptional()
    @IsString()
    @MaxLength(120)
    reason?: string;
}
