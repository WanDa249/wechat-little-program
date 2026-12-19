import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { ResponseInterceptor } from "../src/common/interceptors/response.interceptor";

describe("Auth (e2e)", () => {
    let app: INestApplication;

    beforeAll(async () => {
        process.env.JWT_ACCESS_SECRET = "test-access";
        process.env.JWT_REFRESH_SECRET = "test-refresh";
        process.env.STORE_FILE = "./data/store.test.json";

        const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
        app = moduleRef.createNestApplication();
        app.setGlobalPrefix("api");
        app.useGlobalInterceptors(new ResponseInterceptor());
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it("login + me", async () => {
        const login = await request(app.getHttpServer())
            .post("/api/auth/login/wechat")
            .send({ code: "demo-user", nickName: "测试用户" })
            .expect(201);

        const accessToken = login.body.data.accessToken;

        const me = await request(app.getHttpServer())
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${accessToken}`)
            .expect(200);

        expect(me.body.data.openId).toBe("wx-demo-user");
    });
});
