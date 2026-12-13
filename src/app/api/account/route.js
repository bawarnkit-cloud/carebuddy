import { prisma } from "@/lib/prisma";
import { route, ok, fail, readJson } from "@/lib/api";
import { decrypt } from "@/lib/crypto";
import { verifyPassword, destroySession } from "@/lib/auth";

// GET: ดาวน์โหลดข้อมูลทั้งหมดของตัวเอง (สิทธิ์ขอรับข้อมูลตาม PDPA)
export const GET = route(async ({ user }) => {
  const [consents, moods, assessments, chats, voices] = await Promise.all([
    prisma.consent.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } }),
    prisma.moodEntry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.assessment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    prisma.chatMessage.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } }),
    prisma.voiceSample.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
  ]);
  const body = {
    exportedAt: new Date().toISOString(),
    user,
    consents,
    moods: moods.map(({ noteEnc, ...m }) => ({ ...m, note: decrypt(noteEnc) })),
    assessments,
    chatMessages: chats.map(({ contentEnc, ...c }) => ({ ...c, content: decrypt(contentEnc) })),
    voiceSamples: voices,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="carebuddy-data-${user.id}.json"`,
      "Cache-Control": "no-store",
    },
  });
}, { auth: true });

// DELETE {scope: "data" | "account", password}
export const DELETE = route(async ({ req, user }) => {
  const { scope, password } = await readJson(req);
  if (!["data", "account"].includes(scope)) return fail("ไม่ทราบประเภทการลบ");
  const full = await prisma.user.findUnique({ where: { id: user.id } });
  if (!(await verifyPassword(String(password || ""), full.passwordHash))) return fail("รหัสผ่านไม่ถูกต้อง", 401);
  if (scope === "account") {
    await prisma.user.delete({ where: { id: user.id } }); // ลบข้อมูลทั้งหมดตาม onDelete: Cascade
    await destroySession();
    return ok({ deleted: "account" });
  }
  await prisma.$transaction([
    prisma.moodEntry.deleteMany({ where: { userId: user.id } }),
    prisma.assessment.deleteMany({ where: { userId: user.id } }),
    prisma.chatMessage.deleteMany({ where: { userId: user.id } }),
    prisma.voiceSample.deleteMany({ where: { userId: user.id } }),
  ]);
  return ok({ deleted: "data" });
}, { auth: true });
