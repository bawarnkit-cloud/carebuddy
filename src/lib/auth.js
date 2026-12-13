// ระบบบัญชีผู้ใช้: รหัสผ่าน bcrypt, session token สุ่มเก็บในคุกกี้ httpOnly
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./prisma.js";
import { sha256 } from "./crypto.js";
import { CONSENT_TYPES } from "./content.js";

const COOKIE = "cb_session";
const MAX_AGE_DAYS = 30;

export const hashPassword = (pw) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw, hash) => bcrypt.compare(pw, hash);

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + MAX_AGE_DAYS * 864e5);
  await prisma.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE);
}

/** ผู้ใช้ที่ล็อกอินอยู่ หรือ null */
export async function getCurrentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date()) return null;
  const { id, email, displayName, createdAt } = s.user;
  return { id, email, displayName, createdAt };
}

/** สถานะความยินยอมล่าสุดของแต่ละประเภท */
export async function getConsents(userId) {
  const rows = await prisma.consent.findMany({ where: { userId }, orderBy: { id: "desc" } });
  const out = {};
  for (const type of Object.keys(CONSENT_TYPES)) out[type] = rows.find((r) => r.type === type)?.granted ?? false;
  return out;
}
