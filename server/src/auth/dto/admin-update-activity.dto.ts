import { IsArray, IsIn, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class AdminUpdateActivityDto {
    @IsOptional()
    @IsString()
    @MaxLength(80)
    title?: string;

    @IsOptional()
    @IsString()
    cover?: string;

    @IsOptional()
    @IsString()
    @MaxLength(80)
    category?: string;

    @IsOptional()
    @IsString()
    @MaxLength(120)
    location?: string;

    @IsOptional()
    @IsString()
    date?: string;

    @IsOptional()
    @IsString()
    time?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsString()
    estimatedDuration?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @IsOptional()
    @IsArray()
    timeline?: Array<{ time: string; content: string }>;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    rules?: string[];

    @IsOptional()
    @IsNumber()
    latitude?: number;

    @IsOptional()
    @IsNumber()
    longitude?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    participants?: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    maxParticipants?: number;

    @IsOptional()
    @IsIn(["published", "pending", "rejected"])
    status?: "published" | "pending" | "rejected";
}
