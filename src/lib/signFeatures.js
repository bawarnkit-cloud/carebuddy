// ฟีเจอร์จากจุดบนมือสำหรับโมเดลภาษามือไทย (พอร์ตจาก Python: core/sign_features.py)
//
// รูปแบบดิบ 129 ค่า (เหมือน custom_thai_sign.py):
//   lh 63 ค่า (มือ "Left" 21 จุด × x,y,z เทียบกับข้อมือ) + rh 63 ค่า + rel 3 ค่า (ข้อมือขวา - ข้อมือซ้าย)
//
// canonicalize(): ทำให้ไม่ขึ้นกับว่าระบบจับเป็นมือซ้ายหรือขวา
//   - มือเดียว: ใส่ช่อง A เสมอ ถ้าเป็นมือซ้ายให้สะท้อนแกน x
//   - สองมือ: เรียงตามตำแหน่งบนจอ (ซ้ายก่อน)
//   - ปรับขนาดมือด้วยระยะข้อมือ → ข้อนิ้วกลาง (จุด 9) ไม่ขึ้นกับระยะห่างจากกล้อง
// ผลลัพธ์ 130 ค่า = A(63) + B(63) + ระยะข้อมือ(3) + ธงสองมือ(1)

export const N_RAW = 129;
export const N_CANON = 130;

function scaleHand(h) {
  const s = Math.hypot(h[27], h[28]) || 1; // จุด 9: index 27,28 (x,y)
  return h.map((v) => v / s);
}

export function canonicalize(raw) {
  if (raw.length !== N_RAW) throw new Error("ต้องมี 129 ค่า");
  const lh = raw.slice(0, 63);
  const rh = raw.slice(63, 126);
  const rel = raw.slice(126, 129);
  const hasL = lh.some((v) => v !== 0);
  const hasR = rh.some((v) => v !== 0);
  let a = new Array(63).fill(0);
  let b = new Array(63).fill(0);
  let off = [0, 0, 0];

  if (hasL && hasR) {
    if (rel[0] < 0) {
      a = rh; b = lh; off = rel.map((v) => -v);
    } else {
      a = lh; b = rh; off = rel;
    }
  } else if (hasR) {
    a = rh;
  } else if (hasL) {
    a = lh.map((v, i) => (i % 3 === 0 ? -v : v));
  }
  return [...scaleHand(a), ...scaleHand(b), ...off, hasL && hasR ? 1 : 0];
}

/** ส่งเข้าโมเดล MLP (W0,b0,W1,b1) คืน [{label, p}] เรียงจากมากไปน้อย */
export function predict(model, raw) {
  const x = canonicalize(raw);
  const h = model.b0.map((b, j) => {
    let s = b;
    for (let i = 0; i < x.length; i++) s += x[i] * model.W0[i][j];
    return Math.max(s, 0);
  });
  const z = model.b1.map((b, k) => {
    let s = b;
    for (let j = 0; j < h.length; j++) s += h[j] * model.W1[j][k];
    return s;
  });
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const sum = e.reduce((s, v) => s + v, 0);
  return e.map((v, i) => ({ label: model.labels[i], p: v / sum })).sort((p, q) => q.p - p.p);
}

/** สร้างฟีเจอร์ดิบจากผล HandLandmarker (landmarks + handedness) */
export function rawFromLandmarks(landmarks, handedness) {
  const slots = [null, null];
  landmarks.forEach((lms, i) => {
    const name = handedness[i]?.[0]?.categoryName?.toLowerCase();
    slots[name === "left" ? 0 : 1] = lms.map((p) => [p.x, p.y, p.z]);
  });
  if (!slots[0] && !slots[1]) return null;
  const feats = [];
  for (const s of slots) {
    if (!s) feats.push(...new Array(63).fill(0));
    else feats.push(...s.flatMap((p) => [p[0] - s[0][0], p[1] - s[0][1], p[2] - s[0][2]]));
  }
  if (slots[0] && slots[1]) feats.push(slots[1][0][0] - slots[0][0][0], slots[1][0][1] - slots[0][0][1], slots[1][0][2] - slots[0][0][2]);
  else feats.push(0, 0, 0);
  return feats;
}
