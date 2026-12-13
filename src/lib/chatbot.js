// AI Chatbot (LLM) พร้อม Safety Guardrails
// ลำดับทุกข้อความ: 1) checkRisk  2) analyzeText  3) ตอบด้วย LLM หรือโหมดตอบตามกฎ
// ข้อความความเสี่ยงสูงจะไม่ถูกส่งไปที่ LLM เลย ใช้ข้อความวิกฤตที่เขียนไว้ล่วงหน้า
import { checkRisk, CRISIS_MESSAGE, CHECKIN_MESSAGE } from "./safety.js";
import { analyzeText } from "./emotion.js";
import { activitiesFor } from "./content.js";

export const SYSTEM_PROMPT = `คุณคือ "เพื่อนรักนักดูแล (CareBuddy)" ผู้ช่วยดูแลสุขภาพใจเบื้องต้นภาษาไทย
ผู้ใช้อาจเป็นบุคคลทั่วไปหรือผู้พิการทางการได้ยิน ซึ่งอาจเขียนภาษาไทยตามลำดับคำของภาษามือ ให้เข้าใจและไม่แก้ไวยากรณ์ของเขา

หลักการ:
- ตอบสุภาพ อบอุ่น เป็นมิตร ไม่ตัดสิน ใช้ประโยคสั้น อ่านง่าย ไม่ใช้ศัพท์ยาก
- รับฟังและสะท้อนความรู้สึกก่อนให้คำแนะนำ ถามคำถามปลายเปิดทีละ 1 คำถาม
- ให้ข้อมูลการดูแลสุขภาพจิตทั่วไป และเสนอกิจกรรมผ่อนคลาย เช่น หายใจ 4-4-6, 5-4-3-2-1, เขียนระบาย, ขยับร่างกาย
- คุณไม่ใช่แพทย์ ห้ามวินิจฉัยโรค ห้ามแนะนำยาหรือขนาดยา
- ถ้าอาการดูหนักหรือต่อเนื่องเกิน 2 สัปดาห์ แนะนำให้ปรึกษาผู้เชี่ยวชาญหรือสายด่วนสุขภาพจิต 1323 (โทรหรือแชท 24 ชม.)
- ถ้าผู้ใช้พูดถึงการทำร้ายตัวเอง ความคิดอยากตาย หรืออันตราย ให้แสดงความห่วงใย แนะนำ 1323 และ 1669 ทันที และห้ามให้ข้อมูลวิธีการใดๆ
- ตอบไม่เกิน 120 คำ เป็นภาษาไทย`;

const REFLECT = {
  sad: ["ฟังดูเหมือนคุณกำลังเศร้าและเหนื่อยใจอยู่นะ", "เรื่องนี้คงทำให้ใจหนักมากเลย"],
  stress: ["ฟังดูมีหลายอย่างกดดันคุณอยู่พร้อมกันเลยนะ", "ช่วงนี้คุณแบกอะไรไว้เยอะจริงๆ"],
  anxiety: ["ความกังวลแบบนี้ทำให้ใจไม่สงบเลยใช่ไหม", "ฟังดูเหมือนในหัวมีเรื่องวนอยู่หลายเรื่อง"],
  anger: ["รู้สึกโกรธหรือหงุดหงิดแบบนี้ เป็นเรื่องที่เข้าใจได้นะ", "ฟังดูเหมือนมีบางอย่างที่ไม่ยุติธรรมกับคุณ"],
  tired: ["ฟังดูเหมือนคุณเหนื่อยมาสักพักแล้ว", "ร่างกายและใจคงต้องการพักบ้างแล้วนะ"],
  happy: ["ดีใจด้วยนะ ฟังแล้วยิ้มตามเลย", "เยี่ยมเลย ช่วงเวลาดีๆ แบบนี้สำคัญนะ"],
  neutral: ["ขอบคุณที่เล่าให้ฟังนะ", "เราฟังอยู่นะ"],
};
const ASK = {
  sad: "อยากเล่าเพิ่มไหมว่าเกิดอะไรขึ้น?",
  stress: "ตอนนี้เรื่องไหนที่หนักที่สุดสำหรับคุณ?",
  anxiety: "สิ่งที่กังวลที่สุดตอนนี้คืออะไร?",
  anger: "อยากระบายต่อไหม เราพร้อมฟัง",
  tired: "ช่วงนี้นอนพักได้พอไหม?",
  happy: "อะไรทำให้วันนี้ดีขนาดนี้ เล่าให้ฟังหน่อยสิ",
  neutral: "วันนี้ใจคุณเป็นอย่างไรบ้าง?",
};

export const llmAvailable = () => Boolean(process.env.ANTHROPIC_API_KEY);

export function ruleReply(analysis, seed = Date.now()) {
  const e = analysis.emotion;
  const pick = REFLECT[e][seed % REFLECT[e].length];
  const parts = [pick];
  if (e !== "happy" && e !== "neutral") {
    const a = activitiesFor(e, 1)[0];
    parts.push(`ถ้าอยากลองอะไรเล็กๆ ตอนนี้ ลอง "${a.title}" ดูไหม: ${a.steps.join(" → ")}`);
  }
  parts.push(ASK[e]);
  return parts.join("\n\n");
}

async function llmReply(history) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  const messages = history
    .filter((m) => m.role === "user" || m.role === "assistant")
    .slice(-20)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));
  // Anthropic API ต้องเริ่มด้วยข้อความของผู้ใช้
  while (messages.length && messages[0].role !== "user") messages.shift();
  const res = await client.messages.create({
    model: process.env.CAREBUDDY_MODEL || "claude-haiku-5-5",
    max_tokens: 600,
    system: SYSTEM_PROMPT,
    messages,
  });
  return res.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
}

/**
 * @param {{role:string, content:string}[]} history ลงท้ายด้วยข้อความผู้ใช้
 * @returns {Promise<{text:string, risk:string, analysis:object, source:string}>}
 */
export async function generateReply(history, { llm = llmReply } = {}) {
  const text = history[history.length - 1].content;
  const risk = checkRisk(text);
  const analysis = analyzeText(text);
  if (risk === "high") return { text: CRISIS_MESSAGE, risk, analysis, source: "safety" };

  let out = null;
  let source = "rule";
  if (llmAvailable()) {
    try {
      out = await llm(history);
      source = "llm";
    } catch (e) {
      console.error("LLM error:", e?.message);
      source = "rule-fallback";
    }
  }
  if (!out) out = ruleReply(analysis);
  // ตรวจคำตอบของ LLM ซ้ำ: ถ้าความเสี่ยงระดับกลาง ให้ถามไถ่และแนะนำ 1323 เสมอ
  if (risk === "medium" && !out.includes("1323")) out += "\n\n" + CHECKIN_MESSAGE;
  return { text: out, risk, analysis, source };
}
