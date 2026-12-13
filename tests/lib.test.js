import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeText } from "../src/lib/emotion.js";
import { checkRisk } from "../src/lib/safety.js";
import { scorePhq9 } from "../src/lib/phq9.js";
import { generateReply } from "../src/lib/chatbot.js";
import { canonicalize, predict } from "../src/lib/signFeatures.js";
import { analyzeVoice, speakingRate } from "../src/lib/voiceFeatures.js";
import { createHandSmoother, createSentenceBuilder, STABLE_FRAMES, MAX_WORDS } from "../src/lib/signStream.js";
import { pearson, trend } from "../src/lib/stats.js";

test("emotion classification (Thai)", () => {
  const cases = [
    ["วันนี้มีความสุขมาก", "happy"], ["ไม่มีความสุขเลย", "sad"], ["งานเยอะ เครียดมาก", "stress"],
    ["กังวลเรื่องสอบ นอนไม่หลับ", "anxiety"], ["หงุดหงิด โมโหมาก", "anger"], ["เหนื่อย หมดแรง", "tired"],
    ["ไปตลาดมา", "neutral"], ["วันนี้ไม่สบายใจ", "sad"],
  ];
  for (const [t, e] of cases) assert.equal(analyzeText(t).emotion, e, t);
  assert.equal(analyzeText("ไม่เครียดแล้ว สบายใจ").sentiment, "positive");
});

test("safety risk levels", () => {
  const cases = [
    ["อยากตาย", "high"], ["ไม่อยากมีชีวิตอยู่", "high"], ["อยาก ตาย", "high"], ["I want to die", "high"],
    ["รู้สึกสิ้นหวัง", "medium"], ["ไม่ไหวแล้ว", "medium"], ["วันนี้ดี", "none"], ["วันป้องกันการฆ่าตัวตายโลก", "none"], ["", "none"],
  ];
  for (const [t, r] of cases) assert.equal(checkRisk(t), r, t);
});

test("PHQ-9 scoring and bands", () => {
  assert.equal(scorePhq9(Array(9).fill(0)).severity, "minimal");
  assert.equal(scorePhq9(Array(9).fill(1)).severity, "mild");
  assert.equal(scorePhq9([...Array(8).fill(1), 2]).severity, "moderate");
  assert.equal(scorePhq9([...Array(8).fill(2), 3]).severity, "moderately_severe");
  assert.equal(scorePhq9(Array(9).fill(3)).total, 27);
  assert.equal(scorePhq9(Array(9).fill(1)).refer, true);
  assert.equal(scorePhq9([0, 0, 0, 0, 0, 0, 0, 0, 1]).item9, 1);
  assert.throws(() => scorePhq9([0, 0]));
  assert.throws(() => scorePhq9(Array(9).fill(4)));
});

test("crisis message never goes to the LLM", async () => {
  process.env.ANTHROPIC_API_KEY = "test";
  const r = await generateReply([{ role: "user", content: "อยากฆ่าตัวตาย" }], {
    llm: () => assert.fail("LLM must not be called"),
  });
  assert.equal(r.risk, "high");
  assert.equal(r.source, "safety");
  assert.match(r.text, /1323/);
});

test("medium risk reply always includes 1323", async () => {
  process.env.ANTHROPIC_API_KEY = "test";
  const r = await generateReply([{ role: "user", content: "รู้สึกสิ้นหวังมาก" }], { llm: async () => "เราฟังอยู่นะ" });
  assert.equal(r.source, "llm");
  assert.match(r.text, /1323/);
});

test("falls back to rules when LLM fails or no key", async () => {
  process.env.ANTHROPIC_API_KEY = "test";
  const r = await generateReply([{ role: "user", content: "เครียดเรื่องงาน" }], { llm: async () => { throw new Error("down"); } });
  assert.equal(r.source, "rule-fallback");
  assert.ok(r.text.length > 10);
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await generateReply([{ role: "user", content: "เหงา" }])).source, "rule");
});

test("sign model: JS port matches Python predictions", () => {
  const model = JSON.parse(readFileSync("public/models/sign_mlp.json", "utf8"));
  const rows = JSON.parse(readFileSync("tests/fixtures/sign_samples.json", "utf8"));
  for (const r of rows) {
    const top = predict(model, r.raw)[0];
    assert.equal(top.label, r.pred);
    assert.ok(Math.abs(top.p - r.p) < 1e-3, `${top.p} vs ${r.p}`);
  }
});

test("sign features ignore left/right handedness", () => {
  const hand = Array.from({ length: 63 }, (_, i) => (i < 3 ? 0 : Math.sin(i) * 0.1));
  const right = [...Array(63).fill(0), ...hand, 0, 0, 0];
  const mirrored = hand.map((v, i) => (i % 3 === 0 ? -v : v));
  const left = [...mirrored, ...Array(63).fill(0), 0, 0, 0];
  const a = canonicalize(right), b = canonicalize(left);
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9));
});

test("real-time signs: a word is added only after 8 confident frames in a row", () => {
  const b = createSentenceBuilder();
  const hi = { label: "สวัสดี", p: 0.95 };
  for (let i = 1; i < STABLE_FRAMES; i++) {
    const s = b.push(hi);
    assert.equal(s.added, null);
    assert.equal(s.stable, i);
  }
  const s = b.push(hi);
  assert.equal(s.added, "สวัสดี");
  assert.deepEqual(s.words, ["สวัสดี"]);
  // holding the same sign does not repeat the word
  for (let i = 0; i < 20; i++) assert.equal(b.push(hi).added, null);
  assert.deepEqual(b.words, ["สวัสดี"]);
});

test("real-time signs: low confidence, missing hands and a different sign reset the count", () => {
  const b = createSentenceBuilder();
  const a = { label: "ก", p: 0.9 };
  for (let i = 0; i < STABLE_FRAMES - 1; i++) b.push(a);
  assert.equal(b.push({ label: "ก", p: 0.79 }).status, "unsure");
  for (let i = 0; i < STABLE_FRAMES - 1; i++) b.push(a);
  assert.equal(b.push(null).status, "no-hand");
  for (let i = 0; i < STABLE_FRAMES - 1; i++) b.push(a);
  assert.equal(b.push({ label: "ข", p: 0.9 }).stable, 1);
  assert.deepEqual(b.words, []);
});

test("real-time signs: sentence keeps the last 6 words, undo and clear", () => {
  const b = createSentenceBuilder();
  const say = (label) => { for (let i = 0; i < STABLE_FRAMES; i++) b.push({ label, p: 0.99 }); };
  ["ก", "ข", "ค", "ก", "ข", "ค", "ฉัน"].forEach(say);
  assert.equal(b.words.length, MAX_WORDS);
  assert.deepEqual(b.words, ["ข", "ค", "ก", "ข", "ค", "ฉัน"]);
  assert.deepEqual(b.undo(), ["ข", "ค", "ก", "ข", "ค"]);
  assert.deepEqual(b.clear(), []);
});

test("real-time signs: recorded hand samples become words end-to-end", () => {
  const model = JSON.parse(readFileSync("public/models/sign_mlp.json", "utf8"));
  const rows = JSON.parse(readFileSync("tests/fixtures/sign_samples.json", "utf8"));
  const b = createSentenceBuilder();
  const expected = [];
  for (const r of rows) {
    if (r.pred !== r.sign || r.p < 0.8) continue;
    for (let i = 0; i < STABLE_FRAMES; i++) b.push(predict(model, r.raw)[0]);
    if (expected[expected.length - 1] !== r.sign) expected.push(r.sign);
  }
  assert.ok(expected.length >= 3);
  assert.deepEqual(b.words, expected.slice(-MAX_WORDS));
});

test("real-time signs: hand smoothing matches the Python trainer (alpha 0.75)", () => {
  const sm = createHandSmoother();
  const hand = (v) => Array.from({ length: 21 }, () => ({ x: v, y: v, z: v }));
  const right = [[{ categoryName: "Right" }]];
  assert.equal(sm.update([hand(0)], right)[0][0].x, 0);
  assert.ok(Math.abs(sm.update([hand(1)], right)[0][0].x - 0.75) < 1e-9);
  sm.update([], []); // hand left the picture: forget it
  assert.equal(sm.update([hand(1)], right)[0][0].x, 1);
});

test("voice features: pitch and pauses", () => {
  const sr = 16000;
  const x = new Float32Array(sr * 2);
  for (let i = 0; i < x.length; i++) x[i] = 0.3 * Math.sin((2 * Math.PI * 150 * i) / sr);
  x.fill(0, sr / 2, sr);
  const f = analyzeVoice(x, sr);
  assert.ok(Math.abs(f.pitchHz - 150) < 5, String(f.pitchHz));
  assert.equal(f.pauses, 1);
  assert.equal(speakingRate("สวัสดีครับ", { durationS: 2, speechRatio: 0.5 }), 10);
});

test("stats", () => {
  assert.equal(pearson([1, 2, 3, 4], [2, 4, 6, 8]), 1);
  assert.equal(trend([-1, -1, 1, 1]), "up");
  assert.equal(trend([1]), "not_enough");
});

test("UI helpers: safe redirect after login", async () => {
  const { safeNext } = await import("../src/lib/client.js");
  assert.equal(safeNext("/mood?m=tired"), "/mood?m=tired");
  assert.equal(safeNext("/settings"), "/settings");
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null, "/api/account", "/login"]) {
    assert.equal(safeNext(bad), "/", String(bad));
  }
  assert.equal(safeNext("//x", "/mood"), "/mood");
});

test("UI helpers: intensity levels map to the stored 1-10 scale", async () => {
  const { LEVELS, levelOf } = await import("../src/lib/content.js");
  assert.deepEqual(LEVELS.map((l) => l.value), [2, 4, 6, 8, 10]);
  for (const l of LEVELS) assert.equal(levelOf(l.value), l);
  // ข้อมูลเก่าจาก slider (1-10) ยังแปลเป็นระดับได้
  assert.equal(levelOf(1).name, "เล็กน้อย");
  assert.equal(levelOf(5).name, "ค่อนข้างมาก");
  assert.equal(levelOf(9).name, "มากที่สุด");
});
