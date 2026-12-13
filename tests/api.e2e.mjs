// End-to-end API test against a running server:  BASE=http://localhost:3000 node tests/api.e2e.mjs
import assert from "node:assert/strict";
const BASE = process.env.BASE || "http://localhost:3000";
class Client {
  cookie = "";
  async req(path, { method = "GET", body, raw = false } = {}) {
    const r = await fetch(BASE + path, {
      method, body: body ? JSON.stringify(body) : undefined,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(this.cookie ? { Cookie: this.cookie } : {}) },
    });
    const sc = r.headers.get("set-cookie");
    if (sc) this.cookie = sc.split(";")[0].endsWith("=") ? "" : sc.split(";")[0];
    return raw ? r : { status: r.status, json: await r.json() };
  }
}
const step = (n) => console.log("✓", n);
const email = `t${Date.now()}@example.com`;
const a = new Client(), b = new Client(), anon = new Client();

// anonymous access is blocked for personal data
assert.equal((await anon.req("/api/mood")).status, 401);
assert.equal((await anon.req("/api/summary")).status, 401);
assert.equal((await anon.req("/api/account")).status, 401);
step("anonymous users cannot read personal data");

// register validation
assert.equal((await a.req("/api/auth/register", { method: "POST", body: { email: "bad", password: "12345678", displayName: "x", acceptTerms: true } })).status, 400);
assert.equal((await a.req("/api/auth/register", { method: "POST", body: { email, password: "short", displayName: "x", acceptTerms: true } })).status, 400);
assert.equal((await a.req("/api/auth/register", { method: "POST", body: { email, password: "12345678", displayName: "x" } })).status, 400);
step("registration validation");

let r = await a.req("/api/auth/register", { method: "POST", body: { email, password: "password123", displayName: "ทดสอบ", acceptTerms: true, consents: { health_data: false } } });
assert.equal(r.status, 201);
assert.equal((await a.req("/api/auth/register", { method: "POST", body: { email, password: "password123", displayName: "x", acceptTerms: true } })).status, 409);
r = await a.req("/api/auth/me");
assert.equal(r.json.data.user.displayName, "ทดสอบ");
assert.equal(r.json.data.consents.health_data, false);
step("register + session cookie + duplicate email rejected");

// no consent -> cannot store mood
assert.equal((await a.req("/api/mood", { method: "POST", body: { mood: "sad", intensity: 7 } })).status, 403);
// assessment scored but NOT saved without consent
r = await a.req("/api/assessment", { method: "POST", body: { answers: [1, 1, 1, 1, 1, 1, 1, 1, 0] } });
assert.equal(r.json.data.total, 8); assert.equal(r.json.data.saved, false);
step("no health_data consent => nothing stored");

await a.req("/api/consent", { method: "POST", body: { type: "health_data", granted: true } });
r = await a.req("/api/mood", { method: "POST", body: { mood: "sad", intensity: 7, note: "ไม่มีความสุขเลย เหงามาก" } });
assert.equal(r.status, 201); assert.equal(r.json.data.analysis.emotion, "sad");
r = await a.req("/api/mood", { method: "POST", body: { mood: "stressed", intensity: 5, note: "ไม่อยากอยู่แล้ว" } });
assert.equal(r.json.data.risk, "high");
assert.equal((await a.req("/api/mood", { method: "POST", body: { mood: "nope", intensity: 5 } })).status, 400);
assert.equal((await a.req("/api/mood", { method: "POST", body: { mood: "sad", intensity: 11 } })).status, 400);
r = await a.req("/api/mood?days=14");
assert.equal(r.json.data.length, 2); assert.equal(r.json.data[1].note, "ไม่มีความสุขเลย เหงามาก");
step("mood check-in saved, NLP analysis, crisis detection, validation");

r = await a.req("/api/assessment", { method: "POST", body: { answers: [2, 2, 1, 1, 1, 1, 1, 1, 1] } });
assert.equal(r.json.data.saved, true); assert.equal(r.json.data.item9, 1); assert.equal(r.json.data.severity, "moderate");
assert.equal((await a.req("/api/assessment", { method: "POST", body: { answers: [1, 2] } })).status, 400);
step("PHQ-9 saved with consent");

// chat: not stored without consent
r = await a.req("/api/chat", { method: "POST", body: { messages: [{ role: "user", content: "เครียดเรื่องงานมาก" }] } });
assert.equal(r.json.data.source, "rule"); assert.equal(r.json.data.analysis.emotion, "stress");
r = await a.req("/api/chat", { method: "POST", body: { messages: [{ role: "user", content: "อยากตาย" }] } });
assert.equal(r.json.data.risk, "high"); assert.equal(r.json.data.source, "safety");
assert.equal((await a.req("/api/chat")).json.data.messages.length, 0);
await a.req("/api/consent", { method: "POST", body: { type: "chat_history", granted: true } });
await a.req("/api/chat", { method: "POST", body: { messages: [{ role: "user", content: "สวัสดี" }] } });
assert.equal((await a.req("/api/chat")).json.data.messages.length, 2);
step("chat: safety first, history only stored with consent");

// voice: needs consent; features only
const vf = { durationS: 5, loudnessDb: -22.5, pitchHz: 180, pitchVarHz: 20, speechRatio: 0.7, pauses: 2, meanPauseS: 0.4, speakingRate: 9.5, emotion: "stress" };
assert.equal((await a.req("/api/voice", { method: "POST", body: vf })).status, 403);
await a.req("/api/consent", { method: "POST", body: { type: "voice_data", granted: true } });
assert.equal((await a.req("/api/voice", { method: "POST", body: vf })).status, 201);
assert.equal((await a.req("/api/voice", { method: "POST", body: { ...vf, speechRatio: 5 } })).status, 400);
step("voice features need consent and are validated");

r = await a.req("/api/summary?days=30");
assert.equal(r.json.data.checkins, 2); assert.equal(r.json.data.assessments.length, 1); assert.equal(r.json.data.voice.samples, 1);
step("summary");

// user B cannot see user A's data
await b.req("/api/auth/register", { method: "POST", body: { email: "b" + email, password: "password123", displayName: "B", acceptTerms: true, consents: { health_data: true } } });
assert.equal((await b.req("/api/mood?days=30")).json.data.length, 0);
assert.equal((await b.req("/api/summary")).json.data.checkins, 0);
step("data isolation between users");

// text analysis API
r = await anon.req("/api/analyze", { method: "POST", body: { text: "กังวลเรื่องสอบ นอนไม่หลับ" } });
assert.equal(r.json.data.emotion, "anxiety");
step("text analysis API");

// export + delete
const exp = await a.req("/api/account", { raw: true });
const data = await exp.json();
assert.equal(data.moods.length, 2); assert.equal(data.chatMessages.length, 2);
assert.equal((await a.req("/api/account", { method: "DELETE", body: { scope: "data", password: "wrong" } })).status, 401);
await a.req("/api/account", { method: "DELETE", body: { scope: "data", password: "password123" } });
assert.equal((await a.req("/api/summary")).json.data.checkins, 0);
step("export data + delete data (password confirmed)");

// logout / login
await a.req("/api/auth/logout", { method: "POST" });
assert.equal((await a.req("/api/summary")).status, 401);
assert.equal((await a.req("/api/auth/login", { method: "POST", body: { email, password: "nope" } })).status, 401);
assert.equal((await a.req("/api/auth/login", { method: "POST", body: { email, password: "password123" } })).status, 200);
await a.req("/api/account", { method: "DELETE", body: { scope: "account", password: "password123" } });
assert.equal((await a.req("/api/auth/login", { method: "POST", body: { email, password: "password123" } })).status, 401);
step("logout, login, delete account");

r = await anon.req("/api/sign-videos");
assert.equal(r.json.data.verified.length, 0); assert.equal(r.json.data.planned.length, 4);
step("sign videos: unverified are not published");
console.log("ALL API TESTS PASSED");
