import { BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";

type UploadedBinaryFile = {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

const IMAGE_MIME_TO_EXT: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif"
};

const DOCUMENT_MIME_TO_EXT: Record<string, string> = {
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "text/plain": ".txt",
    "text/markdown": ".md"
};

const DOCUMENT_ALLOWED_EXTS = new Set([".pdf", ".doc", ".docx", ".txt", ".md"]);

function detectImageExtension(buffer: Buffer): string | null {
    if (buffer.length < 12) return null;
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return ".jpg";
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return ".png";
    if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) return ".gif";
    if (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return ".webp";
    }
    return null;
}

function resolveSafeExtension(kind: "images" | "documents", file: UploadedBinaryFile): string {
    const mime = (file.mimetype || "").toLowerCase();
    if (kind === "images") {
        const detected = detectImageExtension(file.buffer);
        const mapped = IMAGE_MIME_TO_EXT[mime];
        if (!detected || !mapped) {
            throw new BadRequestException("仅支持 JPG/PNG/WEBP/GIF 格式图片");
        }
        return detected;
    }

    const fromName = extname(file.originalname || "").toLowerCase();
    const mapped = DOCUMENT_MIME_TO_EXT[mime];
    if (mapped) return mapped;
    if (fromName && DOCUMENT_ALLOWED_EXTS.has(fromName)) {
        return fromName;
    }
    throw new BadRequestException("仅支持 PDF/DOC/DOCX/TXT/MD 文档格式");
}

async function persistUpload(kind: "images" | "documents", file: UploadedBinaryFile, maxBytes: number) {
    if (!file || !file.buffer || file.buffer.length === 0) {
        throw new BadRequestException("未获取到上传文件");
    }
    if (file.size > maxBytes || file.buffer.length > maxBytes) {
        throw new BadRequestException(`文件大小不能超过 ${Math.round(maxBytes / (1024 * 1024))}MB`);
    }

    const ext = resolveSafeExtension(kind, file);
    const uploadRoot = (process.env.UPLOAD_DIR ?? "").trim() || join(process.cwd(), "uploads");
    const baseDir = join(uploadRoot, kind);
    await mkdir(baseDir, { recursive: true });
    const safeName = `${Date.now()}-${randomUUID()}${ext}`;
    const filePath = join(baseDir, safeName);
    await writeFile(filePath, file.buffer);

    const publicBase = (process.env.UPLOAD_PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, "");
    const relativePath = `/uploads/${kind}/${safeName}`;

    return {
        fileName: file.originalname || safeName,
        mimeType: file.mimetype,
        size: file.size,
        url: publicBase ? `${publicBase}${relativePath}` : relativePath
    };
}

@Controller("uploads")
@UseGuards(JwtAuthGuard)
export class UploadController {
    @Post("images")
    @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_IMAGE_BYTES } }))
    uploadImage(@UploadedFile() file: UploadedBinaryFile) {
        return persistUpload("images", file, MAX_IMAGE_BYTES);
    }

    @Post("documents")
    @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_DOCUMENT_BYTES } }))
    uploadDocument(@UploadedFile() file: UploadedBinaryFile) {
        return persistUpload("documents", file, MAX_DOCUMENT_BYTES);
    }
}
