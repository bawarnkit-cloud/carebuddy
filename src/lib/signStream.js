// ตรรกะของโหมดเรียลไทม์ พอร์ตจาก real_time_app.py
// ไฟล์นี้ไม่มีโค้ดกล้องหรือหน้าจอ จึงทดสอบด้วย npm test ได้
//
//   Python (real_time_app.py)              JavaScript (ไฟล์นี้)
//   CONF_THRESHOLD = 0.80                 CONF_THRESHOLD
//   STABLE_FRAMES = 8                      STABLE_FRAMES
//   SMOOTH_ALPHA = 0.75 / prev_hands      createHandSmoother()
//   recent (deque) + messages (ประโยค)     createSentenceBuilder()

export const CONF_THRESHOLD = 0.8; // ความมั่นใจขั้นต่ำที่จะยอมรับคำ
export const STABLE_FRAMES = 8;    // ต้องทายคำเดิมติดกันกี่เฟรมจึงเพิ่มลงประโยค
export const MAX_WORDS = 6;        // ประโยคเก็บได้กี่คำ (เกินแล้วตัดคำแรกทิ้ง)
export const SMOOTH_ALPHA = 0.75;  // น้ำหนักของเฟรมใหม่เวลาทำให้จุดบนมือนิ่งขึ้น

/**
 * ทำให้จุดบนมือนิ่งขึ้น: จุดใหม่ = 0.75 × เฟรมนี้ + 0.25 × เฟรมก่อน (แยกช่องมือ "Left"/"Right")
 * ถ้ามือหายไปจากภาพ จะล้างค่าเดิมของมือนั้น (เหมือน prev_hands[i] = None ใน Python)
 */
export function createHandSmoother(alpha = SMOOTH_ALPHA) {
  let prev = [null, null];
  return {
    update(landmarks = [], handedness = []) {
      const seen = [false, false];
      const next = [null, null];
      const out = landmarks.map((lms, i) => {
        const name = handedness[i]?.[0]?.categoryName?.toLowerCase();
        const slot = name === "left" ? 0 : 1;
        const p = prev[slot];
        const sm = p && p.length === lms.length
          ? lms.map((q, k) => ({
              x: alpha * q.x + (1 - alpha) * p[k].x,
              y: alpha * q.y + (1 - alpha) * p[k].y,
              z: alpha * q.z + (1 - alpha) * p[k].z,
            }))
          : lms.map((q) => ({ x: q.x, y: q.y, z: q.z }));
        next[slot] = sm;
        seen[slot] = true;
        return sm;
      });
      prev = [seen[0] ? next[0] : null, seen[1] ? next[1] : null];
      return out;
    },
    reset() { prev = [null, null]; },
  };
}

/**
 * รับผลทายทีละเฟรม แล้วตัดสินว่าจะเพิ่มคำลงประโยคหรือไม่
 * push(top): top = { label, p } คำที่คะแนนสูงสุดของเฟรมนี้ หรือ null ถ้าไม่พบมือ
 * คืนค่า { status, label, p, stable, added, words }
 *   status: "no-hand" | "unsure" | "ok"
 *   stable: ทายคำเดิมติดกันมาแล้วกี่เฟรม (0..STABLE_FRAMES)
 *   added:  คำที่เพิ่งเพิ่มลงประโยคในเฟรมนี้ (ไม่มี = null)
 */
export function createSentenceBuilder({
  threshold = CONF_THRESHOLD,
  stableFrames = STABLE_FRAMES,
  maxWords = MAX_WORDS,
} = {}) {
  let recent = [];
  let words = [];

  // นับว่าคำล่าสุดซ้ำติดกันมากี่เฟรม (นับจากท้าย)
  const run = (label) => {
    let n = 0;
    for (let i = recent.length - 1; i >= 0 && recent[i] === label; i--) n++;
    return n;
  };
  const snapshot = (status, top, added = null) => ({
    status,
    label: top?.label ?? null,
    p: top?.p ?? 0,
    stable: status === "ok" ? run(top.label) : 0,
    added,
    words: [...words],
  });

  return {
    push(top) {
      if (!top) { recent = []; return snapshot("no-hand", null); }
      if (top.p < threshold) { recent = []; return snapshot("unsure", top); }

      recent.push(top.label);
      if (recent.length > stableFrames) recent.shift();

      let added = null;
      const isStable = recent.length === stableFrames && recent.every((l) => l === top.label);
      if (isStable && words[words.length - 1] !== top.label) {
        words.push(top.label);
        if (words.length > maxWords) words.shift();
        added = top.label;
      }
      return snapshot("ok", top, added);
    },
    clear() { recent = []; words = []; return [...words]; },
    undo() { recent = []; words.pop(); return [...words]; },
    get words() { return [...words]; },
  };
}
