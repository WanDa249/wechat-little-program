import { IsOptional, IsString } from "class-validator";

export class ApproveAuditDto {
    @IsOptional()
    @IsString()
    remark?: string;
}
