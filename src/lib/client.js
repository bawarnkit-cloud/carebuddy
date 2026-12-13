// เรียก API จากฝั่งเบราว์เซอร์ คืนค่า data หรือโยน Error พร้อมข้อความภาษาไทย
export async function api(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw Object.assign(new Error("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ต"), { status: 0 });
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok || !json?.ok) {
    throw Object.assign(new Error(json?.error || "เกิดข้อผิดพลาด กรุณาลองใหม่"), { status: res.status });
  }
  return json.data;
}

export function formatDate(d, withTime = true) {
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(d));
}

/** ปลายทางหลังเข้าสู่ระบบ: รับเฉพาะ path ภายในเว็บนี้ (กัน open redirect) */
export function safeNext(raw, fallback = "/") {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (raw.startsWith("/api/") || raw.startsWith("/login") || raw.startsWith("/register")) return fallback;
  return raw;
}
