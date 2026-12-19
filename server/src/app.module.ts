import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import configuration from "./config/configuration";
import { validate } from "./config/env.validation";
import { DataModule } from "./data/data.module";
import { DatabaseModule } from "./database/database.module";
import { RedisModule } from "./infra/redis/redis.module";
import { HealthModule } from "./health/health.module";
import { AuthModule } from "./auth/auth.module";
import { ActivityModule } from "./activity/activity.module";
import { MessageModule } from "./message/message.module";
import { PublishModule } from "./publish/publish.module";
import { AuditModule } from "./audit/audit.module";
import { UploadModule } from "./upload/upload.module";

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [configuration],
            validate
        }),
        ThrottlerModule.forRoot({
            throttlers: [
                {
                    ttl: Number(process.env.THROTTLE_TTL ?? 60) * 1000,
                    limit: Number(process.env.THROTTLE_LIMIT ?? 120)
                }
            ]
        }),
        DataModule,
        DatabaseModule,
        RedisModule,
        HealthModule,
        AuthModule,
        ActivityModule,
        MessageModule,
        PublishModule,
        UploadModule,
        AuditModule
    ],
    providers: [
        {
            provide: APP_GUARD,
            useClass: ThrottlerGuard
        }
    ]
})
export class AppModule { }
