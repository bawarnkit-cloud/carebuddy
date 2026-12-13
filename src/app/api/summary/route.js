import { prisma } from "@/lib/prisma";
import { route, ok } from "@/lib/api";
import { dailyAverage, dayKey, pearson, trend } from "@/lib/stats";
import { activitiesFor, MOOD_BY_KEY } from "@/lib/content";

export const GET = route(async ({ req, user }) => {
  const days = [7, 30, 90].includes(Number(new URL(req.url).searchParams.get("days")))
    ? Number(new URL(req.url).searchParams.get("days")) : 30;
  const since = new Date(Date.now() - days * 864e5);
  const [moods, assessments, voices] = await Promise.all([
    prisma.moodEntry.findMany({ where: { userId: user.id, createdAt: { gte: since } }, orderBy: { createdAt: "asc" },
      select: { mood: true, valence: true, intensity: true, emotion: true, createdAt: true } }),
    prisma.assessment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" },
      select: { id: true, score: true, severity: true, item9: true, createdAt: true } }),
    prisma.voiceSample.findMany({ where: { userId: user.id, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } }),
  ]);

  const moodCounts = {};
  for (const m of moods) moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
  const topMood = Object.keys(moodCounts).sort((a, b) => moodCounts[b] - moodCounts[a])[0] || null;
  const emotionCounts = {};
  for (const m of moods) if (m.emotion && m.emotion !== "neutral") emotionCounts[m.emotion] = (emotionCounts[m.emotion] || 0) + 1;
  const daily = dailyAverage(moods, "valence");
  const avgValence = moods.length ? Math.round((moods.reduce((s, m) => s + m.valence, 0) / moods.length) * 100) / 100 : null;

  // กิจกรรมแนะนำ: อารมณ์จากข้อความที่พบบ่อยที่สุด หรืออารมณ์ที่เลือกบ่อยที่สุด
  const focus = Object.keys(emotionCounts).sort((a, b) => emotionCounts[b] - emotionCounts[a])[0]
    || (topMood ? MOOD_BY_KEY[topMood].emotion : "neutral");

  // ศึกษาความสัมพันธ์เสียง-อารมณ์: จับคู่ค่าเสียงกับอารมณ์เฉลี่ยของวันเดียวกัน
  const byDay = Object.fromEntries(daily.map((d) => [d.day, d.value]));
  const paired = voices.map((v) => ({ v, mood: byDay[dayKey(v.createdAt)] })).filter((p) => p.mood !== undefined);
  const corr = {};
  for (const k of ["pitchHz", "pitchVarHz", "loudnessDb", "speakingRate", "meanPauseS"]) {
    const pts = paired.filter((p) => p.v[k] != null);
    corr[k] = { n: pts.length, r: pts.length >= 5 ? pearson(pts.map((p) => p.v[k]), pts.map((p) => p.mood)) : null };
  }

  return ok({
    days,
    checkins: moods.length,
    topMood,
    avgValence,
    trend: trend(moods.map((m) => m.valence)),
    daily,
    moodCounts,
    emotionCounts,
    activities: activitiesFor(focus, 2),
    assessments,
    voice: { samples: voices.length, pairedWithMood: paired.length, correlation: corr,
      recent: voices.slice(-5).reverse().map(({ id, createdAt, pitchHz, loudnessDb, speakingRate, pauses, emotion }) =>
        ({ id, createdAt, pitchHz, loudnessDb, speakingRate, pauses, emotion })) },
  });
}, { auth: true });
