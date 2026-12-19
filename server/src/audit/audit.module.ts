import { Module } from "@nestjs/common";
import { DataModule } from "../data/data.module";
import { AuditController } from "./audit.controller";
import { AuditService } from "./audit.service";

@Module({
    imports: [DataModule],
    controllers: [AuditController],
    providers: [AuditService]
})
export class AuditModule { }
