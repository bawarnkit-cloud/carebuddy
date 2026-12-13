import { prisma } from "@/lib/prisma";
import { getCurrentUser, getConsents } from "@/lib/auth";
import { route, ok, readJson } from "@/lib/api";
import { scorePhq9 } from "@/lib/phq9";

export const GET = route(async ({ user }) => {
  const rows = await prisma.assessment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return ok(rows);
}, { auth: true });

// POST {answers:[9 ค่า]} — ให้คะแนนได้ทุกคน บันทึกเฉพาะผู้ที่ล็อกอินและยินยอมเก็บข้อมูลสุขภาพ
export const POST = route(async ({ req }) => {
  const { answers } = await readJson(req);
  let result;
  try {
    result = scorePhq9(answers);
  } catch (e) {
    return Response.json({ ok: false, error: e.message }, { status: 400 });
  }
  const user = await getCurrentUser();
  let saved = false;
  if (user && (await getConsents(user.id)).health_data) {
    await prisma.assessment.create({
      data: { userId: user.id, kind: "PHQ-9", score: result.total, severity: result.severity, answers, item9: result.item9 },
    });
    saved = true;
  }
  return ok({ ...result, saved, loggedIn: Boolean(user) });
});
