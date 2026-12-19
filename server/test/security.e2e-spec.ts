import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { unlinkSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { ResponseInterceptor } from "../src/common/interceptors/response.interceptor";
import { StoreService } from "../src/data/store.service";

describe("Security & Hardening (e2e)", () => {
    let app: INestApplication;
    let storeService: StoreService;
    let accessToken = "";
    let refreshToken = "";
    let uploadedUrl = "";

    beforeAll(async () => {
        process.env.JWT_ACCESS_SECRET = "test-access";
        process.env.JWT_REFRESH_SECRET = "test-refresh";
        process.env.STORE_FILE = "./data/store.security.test.json";

        const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
        app = moduleRef.createNestApplication();
        app.setGlobalPrefix("api");
        app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
        app.useGlobalInterceptors(new ResponseInterceptor());
        await app.init();

        storeService = moduleRef.get(StoreService);

        const suffix = Date.now();
        const reg = await request(app.getHttpServer())
            .post("/api/auth/register/account")
            .send({ account: `sec_${suffix}`, password: "Password123!", nickName: "安全测试用户" })
            .expect(201);

        accessToken = reg.body.data.accessToken;
        refreshToken = reg.body.data.refreshToken;
    });

    afterAll(async () => {
        await app.close();
        try {
            unlinkSync(join(process.cwd(), "data/store.security.test.json"));
        } catch { }
        if (uploadedUrl) {
            try {
                unlinkSync(join(process.cwd(), uploadedUrl.replace(/^\//, "")));
            } catch { }
        }
    });

    it("hashes password with salted scrypt", () => {
        const users = storeService.getState().users;
        const created = users.find((u) => u.name === "安全测试用户");
        expect(created?.passwordHash?.startsWith("scrypt:")).toBe(true);
    });

    it("rejects anonymous upload", async () => {
        await request(app.getHttpServer())
            .post("/api/uploads/images")
            .attach("file", Buffer.from("<html>xss</html>"), { filename: "evil.html", contentType: "text/html" })
            .expect(401);
    });

    it("rejects disguised html upload to image endpoint even when authenticated", async () => {
        await request(app.getHttpServer())
            .post("/api/uploads/images")
            .set("Authorization", `Bearer ${accessToken}`)
            .attach("file", Buffer.from("<html>xss</html>"), { filename: "evil.png", contentType: "image/png" })
            .expect(400);
    });

    it("accepts valid PNG image upload when authenticated", async () => {
        const pngHeader = Buffer.from([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
            0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52
        ]);
        const res = await request(app.getHttpServer())
            .post("/api/uploads/images")
            .set("Authorization", `Bearer ${accessToken}`)
            .attach("file", pngHeader, { filename: "ok.png", contentType: "image/png" })
            .expect(201);

        expect(res.body.data.url).toMatch(/^\/uploads\/images\/.*\.png$/);
        uploadedUrl = res.body.data.url;
    });

    it("blocks registration when activity is full", async () => {
        const fullId = `act-full-${Date.now()}`;
        storeService.mutate((draft) => {
            const sample = draft.activities[0];
            draft.activities.push({
                ...sample,
                id: fullId,
                participants: 2,
                maxParticipants: 2,
                status: "published"
            });
        });

        await request(app.getHttpServer())
            .post(`/api/activities/${fullId}/registrations`)
            .set("Authorization", `Bearer ${accessToken}`)
            .expect(400);
    });

    it("revokes refresh token on logout", async () => {
        await request(app.getHttpServer())
            .post("/api/auth/logout")
            .set("Authorization", `Bearer ${accessToken}`)
            .send({ refreshToken })
            .expect(201);

        await request(app.getHttpServer())
            .post("/api/auth/refresh")
            .send({ refreshToken })
            .expect(401);
    });

    it("reports storage health info", async () => {
        const res = await request(app.getHttpServer())
            .get("/api/health/store")
            .expect(200);

        expect(res.body.data.status).toBe("ok");
        expect(res.body.data.provider).toBe("file-store");
    });
});
