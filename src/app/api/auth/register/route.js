import { prisma } from "@/lib/prisma";
import { hashPassword, createSession } from "@/lib/auth";
import { route, ok, fail, readJson, rateLimit, clientIp } from "@/lib/api";
import { CONSENT_TYPES, CONSENT_VERSION } from "@/lib/content";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST = route(async ({ req }) => {
  if (!rateLimit("register:" + clientIp(req), 10, 60 * 60 * 1000)) return fail("สมัครบ่อยเกินไป กรุณาลองใหม่ภายหลัง", 429);
  const { email, password, displayName, consents = {}, acceptTerms } = await readJson(req);
  const e = String(email || "").trim().toLowerCase();
  const name = String(displayName || "").trim();
  if (!EMAIL_RE.test(e) || e.length > 191) return fail("รูปแบบอีเมลไม่ถูกต้อง");
  if (!name || name.length > 100) return fail("กรุณากรอกชื่อที่ใช้แสดง (ไม่เกิน 100 ตัวอักษร)");
  if (typeof password !== "string" || password.length < 8 || password.length > 128) return fail("รหัสผ่านต้องยาว 8-128 ตัวอักษร");
  if (acceptTerms !== true) return fail("กรุณายอมรับนโยบายความเป็นส่วนตัว");
  if (await prisma.user.findUnique({ where: { email: e } })) return fail("อีเมลนี้ถูกใช้แล้ว", 409);

  const user = await prisma.user.create({
    data: {
      email: e,
      displayName: name,
      passwordHash: await hashPassword(password),
      consents: {
        create: Object.keys(CONSENT_TYPES).map((type) => ({ type, granted: consents[type] === true, version: CONSENT_VERSION })),
      },
    },
  });
  await createSession(user.id);
  return ok({ id: user.id, displayName: user.displayName }, 201);
});
