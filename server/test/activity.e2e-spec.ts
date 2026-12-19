import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { ResponseInterceptor } from "../src/common/interceptors/response.interceptor";

describe("Activity (e2e)", () => {
    let app: INestApplication;
    let accessToken = "";

    beforeAll(async () => {
        process.env.JWT_ACCESS_SECRET = "test-access";
        process.env.JWT_REFRESH_SECRET = "test-refresh";
        process.env.STORE_FILE = "./data/store.test.json";

        const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
        app = moduleRef.createNestApplication();
        app.setGlobalPrefix("api");
        app.useGlobalInterceptors(new ResponseInterceptor());
        await app.init();

        const login = await request(app.getHttpServer())
            .post("/api/auth/login/wechat")
            .send({ code: "demo-user-2", nickName: "活动用户" })
            .expect(201);
        accessToken = login.body.data.accessToken;
    });

    afterAll(async () => {
        await app.close();
    });

    it("list activities", async () => {
        const res = await request(app.getHttpServer()).get("/api/activities").expect(200);
        expect(Array.isArray(res.body.data.list)).toBe(true);
    });

    it("favorite + status", async () => {
        await request(app.getHttpServer())
            .post("/api/activities/act-001/favorite")
            .set("Authorization", `Bearer ${accessToken}`)
            .expect(201);

        const status = await request(app.getHttpServer())
            .get("/api/activities/act-001/favorite-status")
            .set("Authorization", `Bearer ${accessToken}`)
            .expect(200);

        expect(status.body.data.isFavorite).toBe(true);
    });
});
