import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    private logger = new Logger(PrismaService.name);

    async onModuleInit(): Promise<void> {
        const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
        if (!hasDatabaseUrl) {
            this.logger.warn("DATABASE_URL not configured. Prisma DB connection is disabled in local lightweight mode.");
            return;
        }
        try {
            await this.$connect();
            this.logger.log("✓ Database connected successfully");
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : String(error);
            this.logger.error(`❌ Database connection failed: ${errorMessage}`);
            throw error;
        }
    }

    async onModuleDestroy(): Promise<void> {
        await this.$disconnect();
    }
}
