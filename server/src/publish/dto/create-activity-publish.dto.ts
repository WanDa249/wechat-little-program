import { IsArray, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateActivityPublishDto {
    @IsString()
    @IsNotEmpty()
    title!: string;

    @IsString()
    @IsNotEmpty()
    category!: string;

    @IsOptional()
    @IsString()
    cover?: string;

    @IsOptional()
    @IsString()
    proposalFile?: string;

    @IsString()
    @IsNotEmpty()
    location!: string;

    @IsString()
    @IsNotEmpty()
    date!: string;

    @IsString()
    @IsNotEmpty()
    time!: string;

    @IsString()
    @IsNotEmpty()
    description!: string;

    @IsOptional()
    @IsArray()
    tags?: string[];

    @IsOptional()
    @IsArray()
    timeline?: Array<{ time: string; content: string }>;

    @IsOptional()
    @IsArray()
    rules?: string[];

    @IsOptional()
    @IsString()
    estimatedDuration?: string;
}
