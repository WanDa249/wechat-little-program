import { Module } from "@nestjs/common";
import { DataModule } from "../data/data.module";
import { PublishController } from "./publish.controller";
import { PublishService } from "./publish.service";

@Module({
    imports: [DataModule],
    controllers: [PublishController],
    providers: [PublishService]
})
export class PublishModule { }
