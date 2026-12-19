import { IsNotEmpty, IsString } from "class-validator";

export class RejectAuditDto {
    @IsString()
    @IsNotEmpty()
    reason!: string;
}
