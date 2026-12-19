import { Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma } from "@prisma/client";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { PrismaService } from "../database/prisma.service";
import { mergeRealActivityBaseline, seedStore } from "./seed";
import { AppStore } from "./types";

const SNAPSHOT_ID = "primary";

@Injectable()
export class StoreService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(StoreService.name);
    private store: AppStore;
    private readonly storeFilePath: string;
    private readonly useDatabase: boolean;
    private dbWriteChain: Promise<void> = Promise.resolve();
    private pendingWrites = 0;
    private lastPersistedAt = "";

    constructor(
        private readonly configService: ConfigService,
        @Optional() private readonly prismaService?: PrismaService
    ) {
        const configured = this.configService.get<string>("store.file") ?? "./data/store.json";
        this.storeFilePath = resolve(process.cwd(), configured);
        this.useDatabase = Boolean((this.configService.get<string>("database.url") ?? "").trim() && this.prismaService);
        this.store = this.loadFromFileOrSeed();
    }

    async onModuleInit(): Promise<void> {
        if (!this.useDatabase || !this.prismaService) return;

        try {
            const snapshot = await this.prismaService.appStateSnapshot.findUnique({
                where: { id: SNAPSHOT_ID }
            });

            if (snapshot && snapshot.payload && typeof snapshot.payload === "object") {
                const parsed = snapshot.payload as unknown as AppStore;
                const merged = mergeRealActivityBaseline(parsed);
                this.store = merged;
                this.lastPersistedAt = snapshot.updatedAt.toISOString();
                if (JSON.stringify(parsed) !== JSON.stringify(merged)) {
                    await this.persistToDatabase(merged);
                }
                this.logger.log("Loaded application state from Prisma database");
                return;
            }

            await this.persistToDatabase(this.store);
            this.logger.log("Initialized Prisma database snapshot from baseline store");
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            this.logger.error(`Failed to initialize DB state snapshot (run prisma db push / migrate first): ${msg}`);
            throw error;
        }
    }

    async onModuleDestroy(): Promise<void> {
        await this.flush();
    }

    getState(): AppStore {
        return this.store;
    }

    getStorageInfo() {
        return {
            provider: this.useDatabase ? "prisma-mysql" : "file-store",
            pendingWrites: this.pendingWrites,
            lastPersistedAt: this.lastPersistedAt || null,
            filePath: this.useDatabase ? null : this.storeFilePath
        };
    }

    saveState(nextState: AppStore): void {
        this.store = nextState;
        this.persist();
    }

    mutate(mutator: (draft: AppStore) => void): AppStore {
        const draft: AppStore = structuredClone(this.store);
        mutator(draft);
        this.saveState(draft);
        return draft;
    }

    resetWithSeed(): AppStore {
        const seeded = seedStore();
        this.saveState(seeded);
        return seeded;
    }

    async flush(): Promise<void> {
        await this.dbWriteChain;
    }

    private loadFromFileOrSeed(): AppStore {
        if (!existsSync(this.storeFilePath)) {
            const seeded = seedStore();
            if (!this.useDatabase) {
                this.ensureDir();
                this.atomicWriteFile(seeded);
            }
            return seeded;
        }

        const raw = readFileSync(this.storeFilePath, "utf-8");
        const parsed = JSON.parse(raw) as AppStore;
        const merged = mergeRealActivityBaseline(parsed);

        if (!this.useDatabase && JSON.stringify(parsed) !== JSON.stringify(merged)) {
            this.ensureDir();
            this.atomicWriteFile(merged);
        }

        return merged;
    }

    private persist(): void {
        if (this.useDatabase && this.prismaService) {
            const snapshotCopy = structuredClone(this.store);
            this.pendingWrites += 1;
            this.dbWriteChain = this.dbWriteChain
                .then(() => this.persistToDatabase(snapshotCopy))
                .catch((error) => {
                    const msg = error instanceof Error ? error.message : String(error);
                    this.logger.error(`Database snapshot persistence failed: ${msg}`);
                })
                .finally(() => {
                    this.pendingWrites = Math.max(0, this.pendingWrites - 1);
                });
            return;
        }

        this.ensureDir();
        this.atomicWriteFile(this.store);
    }

    private async persistToDatabase(data: AppStore): Promise<void> {
        if (!this.prismaService) return;
        const jsonPayload = data as unknown as Prisma.InputJsonValue;
        const saved = await this.prismaService.appStateSnapshot.upsert({
            where: { id: SNAPSHOT_ID },
            create: {
                id: SNAPSHOT_ID,
                version: 1,
                payload: jsonPayload
            },
            update: {
                version: { increment: 1 },
                payload: jsonPayload
            }
        });
        this.lastPersistedAt = saved.updatedAt.toISOString();
    }

    private atomicWriteFile(data: AppStore): void {
        const tempPath = `${this.storeFilePath}.tmp.${process.pid}.${Date.now()}`;
        writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf-8");
        renameSync(tempPath, this.storeFilePath);
        this.lastPersistedAt = new Date().toISOString();
    }

    private ensureDir(): void {
        const dir = dirname(this.storeFilePath);
        if (!existsSync(dir)) {
            mkdirSync(dir, { recursive: true });
        }
    }
}
