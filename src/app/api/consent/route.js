import { prisma } from "@/lib/prisma";
import { route, ok, fail, readJson } from "@/lib/api";
import { CONSENT_TYPES, CONSENT_VERSION } from "@/lib/content";

// GET: สถานะความยินยอม + ประวัติ  /  POST {type, granted}: ให้หรือถอนความยินยอม
export const GET = route(async ({ user, consents }) => {
  const history = await prisma.consent.findMany({
    where: { userId: user.id },
    orderBy: { id: "desc" },
    take: 50,
    select: { type: true, granted: true, version: true, createdAt: true },
  });
  return ok({ consents, history });
}, { auth: true });

export const POST = route(async ({ req, user }) => {
  const { type, granted } = await readJson(req);
  if (!CONSENT_TYPES[type] || typeof granted !== "boolean") return fail("ข้อมูลความยินยอมไม่ถูกต้อง");
  await prisma.consent.create({ data: { userId: user.id, type, granted, version: CONSENT_VERSION } });
  return ok({ type, granted });
}, { auth: true });
