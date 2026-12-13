import { prisma } from "@/lib/prisma";
import { getCurrentUser, getConsents } from "@/lib/auth";
import { route, ok, fail, readJson, rateLimit, clientIp } from "@/lib/api";
import { generateReply, llmAvailable } from "@/lib/chatbot";
import { encrypt, decrypt } from "@/lib/crypto";

// GET: ประวัติแชท (เฉพาะผู้ที่ยินยอมบันทึกแชท) + โหมดของระบบ
export const GET = route(async () => {
  const user = await getCurrentUser();
  const mode = llmAvailable() ? "llm" : "rule";
  if (!user) return ok({ mode, saving: false, messages: [] });
  const saving = (await getConsents(user.id)).chat_history;
  if (!saving) return ok({ mode, saving, messages: [] });
  const rows = await prisma.chatMessage.findMany({ where: { userId: user.id }, orderBy: { id: "desc" }, take: 60 });
  const messages = rows.reverse().map((r) => ({ id: r.id, role: r.role, content: decrypt(r.contentEnc), risk: r.risk, emotion: r.emotion }));
  return ok({ mode, saving, messages });
});

// POST {messages:[{role,content}]} ลงท้ายด้วยข้อความผู้ใช้
export const POST = route(async ({ req }) => {
  if (!rateLimit("chat:" + clientIp(req), 30, 60 * 1000)) return fail("ส่งข้อความเร็วเกินไป กรุณารอสักครู่", 429);
  const { messages } = await readJson(req);
  if (!Array.isArray(messages) || !messages.length) return fail("ไม่มีข้อความ");
  const history = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  const last = history[history.length - 1];
  if (!last || last.role !== "user" || !last.content.trim()) return fail("กรุณาพิมพ์ข้อความ");

  const reply = await generateReply(history);

  const user = await getCurrentUser();
  if (user && (await getConsents(user.id)).chat_history) {
    await prisma.chatMessage.createMany({
      data: [
        { userId: user.id, role: "user", contentEnc: encrypt(last.content), emotion: reply.analysis.emotion, risk: reply.risk },
        { userId: user.id, role: "assistant", contentEnc: encrypt(reply.text), risk: reply.risk },
      ],
    });
  }
  return ok({
    reply: reply.text,
    risk: reply.risk,
    source: reply.source,
    analysis: { emotion: reply.analysis.emotion, emotionLabel: reply.analysis.emotionLabel, sentimentLabel: reply.analysis.sentimentLabel },
  });
});

// DELETE: ลบประวัติแชททั้งหมดของผู้ใช้
export const DELETE = route(async ({ user }) => {
  const r = await prisma.chatMessage.deleteMany({ where: { userId: user.id } });
  return ok({ deleted: r.count });
}, { auth: true });
