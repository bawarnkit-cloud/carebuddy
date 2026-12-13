// ตัวช่วยสำหรับ API Route Handlers
import { NextResponse } from "next/server";
import { getCurrentUser, getConsents } from "./auth.js";

export const ok = (data, status = 200) => NextResponse.json({ ok: true, data }, { status });
export const fail = (message, status = 400) => NextResponse.json({ ok: false, error: message }, { status });

/** ห่อ handler: จัดการ error กลาง + ตรวจการล็อกอิน/ความยินยอมตามที่กำหนด */
export function route(handler, { auth = false, consent = null } = {}) {
  return async (req, ctx) => {
    try {
      let user = null;
      let consents = null;
      if (auth || consent) {
        user = await getCurrentUser();
        if (!user) return fail("กรุณาเข้าสู่ระบบ", 401);
        consents = await getConsents(user.id);
        if (consent && !consents[consent]) return fail("ยังไม่ได้รับความยินยอมให้เก็บข้อมูลนี้", 403);
      }
      return await handler({ req, ctx, user, consents });
    } catch (e) {
      if (e?.name === "ValidationError") return fail(e.message, 400);
      console.error(e);
      return fail("เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง", 500);
    }
  };
}

export class ValidationError extends Error {
  constructor(m) {
    super(m);
    this.name = "ValidationError";
  }
}

export async function readJson(req) {
  try {
    return await req.json();
  } catch {
    throw new ValidationError("ข้อมูลที่ส่งมาไม่ถูกต้อง");
  }
}

// จำกัดจำนวนครั้ง (ในหน่วยความจำ — พอสำหรับเซิร์ฟเวอร์เครื่องเดียว)
const buckets = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const b = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  b.push(now);
  buckets.set(key, b);
  return b.length <= max;
}

export function clientIp(req) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
