import { Module } from "@nestjs/common";
import { DataModule } from "../data/data.module";
import { MessageController } from "./message.controller";
import { MessageService } from "./message.service";

@Module({
    imports: [DataModule],
    controllers: [MessageController],
    providers: [MessageService]
})
export class MessageModule { }
