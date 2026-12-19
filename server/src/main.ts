import "reflect-metadata";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import compression from "compression";
import helmet from "helmet";
import { join } from "node:path";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { ResponseInterceptor } from "./common/interceptors/response.interceptor";

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    const isProd = (process.env.NODE_ENV ?? "development") === "production";
    const corsOriginRaw = process.env.CORS_ORIGIN ?? (isProd ? "" : "http://localhost:3000,http://localhost:3001");
    const corsOrigins = corsOriginRaw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    const wildcardCors = corsOrigins.length === 0 || corsOrigins.includes("*");

    app.setGlobalPrefix("api");
    app.enableShutdownHooks();
    app.use(
        helmet({
            crossOriginResourcePolicy: false
        })
    );
    const uploadRoot = (process.env.UPLOAD_DIR ?? "").trim() || join(process.cwd(), "uploads");
    app.useStaticAssets(uploadRoot, {
        prefix: "/uploads",
        setHeaders: (res, filePath) => {
            res.setHeader("X-Content-Type-Options", "nosniff");
            if (filePath.includes(`${join("uploads", "documents")}`)) {
                res.setHeader("Content-Disposition", "attachment");
            }
        }
    });
    app.use(compression());
    app.enableCors({
        origin: wildcardCors ? (isProd ? false : "*") : corsOrigins,
        credentials: !wildcardCors
    });
    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
            whitelist: true,
            forbidNonWhitelisted: true
        })
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new ResponseInterceptor());

    const enableSwagger = process.env.ENABLE_SWAGGER !== undefined
        ? process.env.ENABLE_SWAGGER === "true"
        : !isProd;
    if (enableSwagger) {
        const config = new DocumentBuilder()
            .setTitle("Wechat Little Program API")
            .setDescription("Production-ready backend API docs")
            .setVersion("1.0.0")
            .addBearerAuth()
            .build();
        const document = SwaggerModule.createDocument(app, config);
        SwaggerModule.setup("docs", app, document);
    }

    await app.listen(Number(process.env.APP_PORT ?? 3200), "0.0.0.0");
}

bootstrap();
