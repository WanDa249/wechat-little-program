import { Module } from "@nestjs/common";
import { DataModule } from "../data/data.module";
import { ActivityController } from "./activity.controller";
import { ActivityService } from "./activity.service";

@Module({
    imports: [DataModule],
    controllers: [ActivityController],
    providers: [ActivityService]
})
export class ActivityModule { }
