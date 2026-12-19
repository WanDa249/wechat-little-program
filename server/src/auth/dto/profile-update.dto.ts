import { IsOptional, IsString, MaxLength } from "class-validator";

export class ProfileUpdateDto {
    @IsOptional()
    @IsString()
    @MaxLength(30)
    name?: string;

    @IsOptional()
    @IsString()
    avatar?: string;

    @IsOptional()
    @IsString()
    @MaxLength(120)
    bio?: string;

    @IsOptional()
    @IsString()
    @MaxLength(40)
    tagline?: string;
}
