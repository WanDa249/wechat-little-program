import "reflect-metadata";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { seedStore } from "./seed";

const outputPath = resolve(process.cwd(), "data/store.json");
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, JSON.stringify(seedStore(), null, 2), "utf-8");
console.log("Seed completed:", outputPath);
