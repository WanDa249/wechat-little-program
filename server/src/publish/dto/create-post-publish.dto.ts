import { IsArray, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreatePostPublishDto {
    @IsString()
    @IsNotEmpty()
    title!: string;

    @IsString()
    @IsNotEmpty()
    content!: string;

    @IsOptional()
    @IsArray()
    images?: string[];

    @IsOptional()
    @IsArray()
    topics?: string[];
}
