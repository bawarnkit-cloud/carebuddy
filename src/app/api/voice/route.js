import { prisma } from "@/lib/prisma";
import { route, ok, fail, readJson } from "@/lib/api";

const num = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null);

// บันทึกเฉพาะค่าที่วัดได้จากเสียง (ไม่รับไฟล์เสียง) ต้องยินยอม voice_data
export const POST = route(async ({ req, user }) => {
  const f = await readJson(req);
  const data = {
    durationS: num(f.durationS, 0, 600),
    loudnessDb: num(f.loudnessDb, -200, 10),
    pitchHz: num(f.pitchHz, 20, 1000),
    pitchVarHz: num(f.pitchVarHz, 0, 1000),
    speechRatio: num(f.speechRatio, 0, 1),
    pauses: Number.isInteger(f.pauses) && f.pauses >= 0 && f.pauses < 10000 ? f.pauses : null,
    meanPauseS: num(f.meanPauseS, 0, 600),
    speakingRate: num(f.speakingRate, 0, 100),
    emotion: typeof f.emotion === "string" ? f.emotion.slice(0, 16) : null,
  };
  for (const k of ["durationS", "loudnessDb", "speechRatio", "pauses", "meanPauseS"]) {
    if (data[k] === null) return fail("ข้อมูลเสียงไม่ถูกต้อง: " + k);
  }
  const row = await prisma.voiceSample.create({ data: { userId: user.id, ...data } });
  return ok({ id: row.id }, 201);
}, { consent: "voice_data" });
