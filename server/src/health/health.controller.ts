import { Controller, Get } from "@nestjs/common";
import { access } from "node:fs/promises";
import { constants } from "node:fs";
import { PrismaService } from "../database/prisma.service";
import { RedisService } from "../infra/redis/redis.service";
import { StoreService } from "../data/store.service";
import { Public } from "../common/decorators/public.decorator";

@Controller("health")
export class HealthController {
    constructor(
        private readonly prismaService: PrismaService,
        private readonly redisService: RedisService,
        private readonly storeService: StoreService
    ) { }

    @Public()
    @Get()
    health() {
        return {
            status: "ok",
            service: "wechat-little-program-server",
            env: process.env.NODE_ENV ?? "development",
            time: new Date().toISOString()
        };
    }

    @Public()
    @Get("db")
    async healthDb() {
        const provider = (process.env.DATABASE_URL ?? "").startsWith("file:") ? "sqlite" : "mysql";
        if (!process.env.DATABASE_URL) {
            return { status: "disabled", provider: "disabled", reason: "DATABASE_URL not configured" };
        }

        try {
            await this.prismaService.$queryRaw`SELECT 1`;
            return { status: "ok", provider };
        } catch {
            return { status: "error", provider };
        }
    }

    @Public()
    @Get("redis")
    async healthRedis() {
        const status = await this.redisService.ping();
        return { status, provider: "redis" };
    }

    @Public()
    @Get("store")
    async healthStore() {
        const info = this.storeService.getStorageInfo();
        if (info.provider === "prisma-mysql") {
            try {
                await this.prismaService.$queryRaw`SELECT 1`;
                return { status: "ok", ...info };
            } catch {
                return { status: "error", ...info };
            }
        }

        const filePath = info.filePath ?? (process.env.STORE_FILE ?? "./data/store.json");
        try {
            await access(filePath, constants.R_OK | constants.W_OK);
            return { status: "ok", ...info, filePath };
        } catch {
            return { status: "error", ...info, filePath };
        }
    }
}
