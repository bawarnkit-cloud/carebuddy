import { prisma } from "@/lib/prisma";
import { route, ok } from "@/lib/api";

// วิดีโอที่ผ่านการตรวจสอบแล้ว + รายการที่วางแผนไว้ (ไม่ส่งลิงก์วิดีโอของรายการที่ยังไม่ตรวจ)
export const GET = route(async () => {
  const rows = await prisma.signVideo.findMany({ orderBy: { sortOrder: "asc" } });
  return ok({
    verified: rows.filter((r) => r.verified),
    planned: rows.filter((r) => !r.verified).map(({ id, slug, title, summary }) => ({ id, slug, title, summary })),
  });
});
