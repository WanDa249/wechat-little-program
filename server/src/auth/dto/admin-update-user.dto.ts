import { IsArray, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class AdminUpdateUserDto {
    @IsOptional()
    @IsString()
    @MaxLength(40)
    account?: string;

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

    @IsOptional()
    @IsIn(["super_admin", "reviewer", "org_admin", "user"])
    role?: "super_admin" | "reviewer" | "org_admin" | "user";

    @IsOptional()
    @IsInt()
    @Min(0)
    points?: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    level?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    followers?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    following?: number;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    followingOrganizationIds?: string[];
}
