import { Injectable, OnModuleDestroy } from "@nestjs/common";
import Redis from "ioredis";

@Injectable()
export class RedisService implements OnModuleDestroy {
    private client: Redis | null = null;

    constructor() {
        if (process.env.REDIS_URL) {
            this.client = new Redis(process.env.REDIS_URL, {
                maxRetriesPerRequest: 1,
                enableAutoPipelining: true,
                lazyConnect: true
            });
        }
    }

    async ping(): Promise<"ok" | "disabled" | "error"> {
        if (!this.client) {
            return "disabled";
        }
        try {
            if (this.client.status !== "ready") {
                await this.client.connect();
            }
            const res = await this.client.ping();
            return res === "PONG" ? "ok" : "error";
        } catch {
            return "error";
        }
    }

    async onModuleDestroy(): Promise<void> {
        if (this.client) {
            await this.client.quit();
        }
    }
}
