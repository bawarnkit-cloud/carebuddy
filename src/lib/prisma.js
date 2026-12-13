import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// ใช้ client ตัวเดียวตลอดการทำงาน (กันการเปิดการเชื่อมต่อซ้ำตอน dev hot-reload)
const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__prisma ?? new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) });

if (process.env.NODE_ENV !== "production") globalForPrisma.__prisma = prisma;
