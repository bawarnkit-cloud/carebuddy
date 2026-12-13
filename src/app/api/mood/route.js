import { prisma } from "@/lib/prisma";
import { route, ok, fail, readJson } from "@/lib/api";
import { encrypt, decrypt } from "@/lib/crypto";
import { analyzeText } from "@/lib/emotion";
import { checkRisk } from "@/lib/safety";
import { MOOD_BY_KEY } from "@/lib/content";

// GET ?days=14 : ประวัติอารมณ์ของผู้ใช้เอง
export const GET = route(async ({ req, user }) => {
  const days = Math.min(Math.max(Number(new URL(req.url).searchParams.get("days")) || 14, 1), 365);
  const rows = await prisma.moodEntry.findMany({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - days * 864e5) } },
    orderBy: { createdAt: "desc" },
  });
  return ok(rows.map(({ noteEnc, ...r }) => ({ ...r, note: decrypt(noteEnc) })));
}, { auth: true });

// POST {mood, intensity, note}
export const POST = route(async ({ req, user }) => {
  const { mood, intensity, note = "" } = await readJson(req);
  const m = MOOD_BY_KEY[mood];
  const level = Number(intensity);
  if (!m) return fail("กรุณาเลือกอารมณ์");
  if (!Number.isInteger(level) || level < 1 || level > 10) return fail("ระดับความรู้สึกต้องอยู่ระหว่าง 1-10");
  const text = String(note).slice(0, 2000);
  const analysis = text.trim() ? analyzeText(text) : null;
  const entry = await prisma.moodEntry.create({
    data: {
      userId: user.id,
      mood: m.key,
      valence: m.valence,
      intensity: level,
      noteEnc: encrypt(text.trim()),
      emotion: analysis?.emotion ?? null,
      sentiment: analysis?.sentiment ?? null,
      sentimentScore: analysis?.sentimentScore ?? null,
    },
  });
  return ok({ id: entry.id, analysis, risk: checkRisk(text) }, 201);
}, { consent: "health_data" });
