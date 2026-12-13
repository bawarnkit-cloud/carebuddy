import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession } from "@/lib/auth";
import { route, ok, fail, readJson, rateLimit, clientIp } from "@/lib/api";

export const POST = route(async ({ req }) => {
  if (!rateLimit("login:" + clientIp(req), 10, 15 * 60 * 1000)) return fail("ลองเข้าสู่ระบบบ่อยเกินไป กรุณารอ 15 นาที", 429);
  const { email, password } = await readJson(req);
  const user = await prisma.user.findUnique({ where: { email: String(email || "").trim().toLowerCase() } });
  // ข้อความเดียวกันทั้งกรณีไม่มีอีเมลและรหัสผิด เพื่อไม่บอกว่าอีเมลไหนมีในระบบ
  if (!user || !(await verifyPassword(String(password || ""), user.passwordHash))) return fail("อีเมลหรือรหัสผ่านไม่ถูกต้อง", 401);
  await createSession(user.id);
  return ok({ id: user.id, displayName: user.displayName });
});
