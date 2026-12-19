import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { ResponseInterceptor } from "../src/common/interceptors/response.interceptor";

describe("Health (e2e)", () => {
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

    it("GET /api/health", async () => {
        const res = await request(app.getHttpServer()).get("/api/health").expect(200);
        expect(res.body.data.status).toBe("ok");
    });
});
