// เข้ารหัสข้อมูลสุขภาพที่เป็นข้อความ (AES-256-GCM) ก่อนบันทึกลงฐานข้อมูล
import crypto from "node:crypto";

function key() {
  const k = process.env.ENCRYPTION_KEY;
  if (!k) throw new Error("ยังไม่ได้ตั้งค่า ENCRYPTION_KEY ในไฟล์ .env");
  const buf = Buffer.from(k, "base64");
  if (buf.length !== 32) throw new Error("ENCRYPTION_KEY ต้องเป็นข้อมูล 32 ไบต์ในรูป base64");
  return buf;
}

export function encrypt(plain) {
  if (plain == null || plain === "") return null;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([c.update(String(plain), "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), ct.toString("base64")].join(":");
}

export function decrypt(blob) {
  if (!blob) return "";
  const [v, iv, tag, ct] = blob.split(":");
  if (v !== "v1") throw new Error("unknown cipher version");
  const d = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64")), d.final()]).toString("utf8");
}

export function sha256(s) {
  return crypto.createHash("sha256").update(s).digest("hex");
}
