import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateSupportTicketDto {
    @IsString()
    @IsIn(["chat", "bug", "suggestion", "account", "report"])
    category!: "chat" | "bug" | "suggestion" | "account" | "report";

    @IsOptional()
    @IsString()
    @MaxLength(200)
    content?: string;
}
