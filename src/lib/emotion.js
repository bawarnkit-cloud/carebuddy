// AI Text Analysis (NLP): Sentiment Analysis + Emotion Classification ภาษาไทย
//
// เวอร์ชันนี้เป็น baseline แบบพจนานุกรมคำ (lexicon) ที่อธิบายผลได้และทำงานได้โดยไม่ต้องใช้ GPU
// analyzeText() คืนค่ารูปแบบเดียวกับที่โมเดลที่ฝึกแล้วจะคืน จึงเปลี่ยนเป็นโมเดลอื่นได้
// (เช่น WangchanBERTa) โดยไม่ต้องแก้หน้าเว็บ
//
// ภาษาไทยไม่เว้นวรรคระหว่างคำ จึงค้นหาแบบ substring และถือว่าคำถูกปฏิเสธเมื่อมีคำว่า
// "ไม่ / ไม่ได้ / ไม่ค่อย" อยู่ข้างหน้า — "ไม่มีความสุข" จัดเป็นความเศร้า

export const EMOTIONS = {
  happy: "มีความสุข",
  sad: "เศร้า",
  stress: "เครียด",
  anxiety: "วิตกกังวล",
  anger: "โกรธ/หงุดหงิด",
  tired: "เหนื่อยล้า",
  neutral: "เป็นกลาง",
};

const LEXICON = {
  happy: ["มีความสุข", "สุขใจ", "ดีใจ", "สบายใจ", "สนุก", "ยิ้ม", "หัวเราะ", "ภูมิใจ", "ขอบคุณ",
    "ผ่อนคลาย", "อบอุ่น", "รู้สึกดี", "อารมณ์ดี", "ปลื้ม", "โล่งใจ", "สดชื่น", "happy", "glad"],
  sad: ["เศร้า", "เสียใจ", "ร้องไห้", "เหงา", "ว่างเปล่า", "ผิดหวัง", "หมดหวัง", "สิ้นหวัง", "ท้อ",
    "หดหู่", "สูญเสีย", "โดดเดี่ยว", "ไม่มีใคร", "น้อยใจ", "เจ็บปวด", "ไร้ค่า", "sad", "lonely"],
  stress: ["เครียด", "กดดัน", "งานเยอะ", "ไม่ทัน", "ปวดหัว", "หนักใจ", "รับไม่ไหว", "แบกรับ", "เส้นตาย",
    "สอบ", "หนี้", "วุ่นวาย", "ยุ่งมาก", "stress", "pressure"],
  anxiety: ["กังวล", "กลัว", "ใจสั่น", "ประหม่า", "ไม่มั่นใจ", "นอนไม่หลับ", "คิดมาก",
    "ระแวง", "หวั่น", "ใจเต้นแรง", "แพนิค", "panic", "anxious", "worried"],
  anger: ["โกรธ", "หงุดหงิด", "โมโห", "รำคาญ", "เกลียด", "ไม่พอใจ", "แค้น", "หัวร้อน", "angry", "annoyed"],
  tired: ["เหนื่อย", "อ่อนเพลีย", "หมดแรง", "ล้า", "ง่วง", "หมดไฟ", "ไม่มีแรง", "burnout", "tired", "exhausted"],
};

const POSITIVE = new Set(["happy"]);
const NEGATIVE = new Set(["sad", "stress", "anxiety", "anger", "tired"]);
const NEGATORS = ["ไม่ได้", "ไม่ค่อย", "ไม่เคย", "ไม่"];

// คำที่ขึ้นต้นด้วย "ไม่" อยู่แล้ว (เช่น "ไม่มั่นใจ") ไม่ต้องตรวจคำปฏิเสธซ้ำ
function isNegated(text, pos) {
  const window = text.slice(Math.max(0, pos - 8), pos);
  return NEGATORS.some((n) => window.includes(n));
}

export function analyzeText(input) {
  const text = String(input || "").toLowerCase().trim();
  const scores = Object.fromEntries(Object.keys(LEXICON).map((k) => [k, 0]));
  const hits = []; // [start, end, word]

  if (text) {
    for (const [emo, words] of Object.entries(LEXICON)) {
      for (const w of [...words].sort((a, b) => b.length - a.length)) {
        let from = 0;
        let pos;
        while ((pos = text.indexOf(w, from)) !== -1) {
          from = pos + w.length;
          if (hits.some(([s, e]) => pos >= s && pos < e)) continue;
          if (!w.startsWith("ไม่") && isNegated(text, pos)) {
            if (POSITIVE.has(emo)) {
              scores.sad += 1;
              hits.push([pos, pos + w.length, "ไม่" + w]);
            }
            continue;
          }
          scores[emo] += 1;
          hits.push([pos, pos + w.length, w]);
        }
      }
    }
  }

  const pos = [...POSITIVE].reduce((s, e) => s + scores[e], 0);
  const neg = [...NEGATIVE].reduce((s, e) => s + scores[e], 0);
  const total = pos + neg;
  const sentimentScore = total === 0 ? 0 : Math.round(((pos - neg) / total) * 100) / 100;
  const sentiment = total === 0 || Math.abs(sentimentScore) < 0.2 ? "neutral" : sentimentScore > 0 ? "positive" : "negative";
  const emotion = total === 0 ? "neutral" : Object.keys(scores).reduce((a, b) => (scores[b] > scores[a] ? b : a));
  const probs = Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, total ? Math.round((v / total) * 100) / 100 : 0]));

  return {
    sentiment,
    sentimentLabel: { positive: "เชิงบวก", negative: "เชิงลบ", neutral: "เป็นกลาง" }[sentiment],
    sentimentScore,
    emotion,
    emotionLabel: EMOTIONS[emotion],
    scores: probs,
    keywords: hits.sort((a, b) => a[0] - b[0]).map((h) => h[2]),
    method: "lexicon-v1",
  };
}
