// สถิติที่ใช้ในหน้าสรุป (ฝั่งเซิร์ฟเวอร์)
const TZ = "Asia/Bangkok";

export function dayKey(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function dailyAverage(rows, valueKey) {
  const m = new Map();
  for (const r of rows) {
    const k = dayKey(new Date(r.createdAt));
    const a = m.get(k) || [];
    a.push(r[valueKey]);
    m.set(k, a);
  }
  return [...m.entries()].sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, v]) => ({ day, value: Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 100) / 100 }));
}

export function pearson(xs, ys) {
  const n = xs.length;
  if (n < 3) return null;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx && syy ? Math.round((sxy / Math.sqrt(sxx * syy)) * 100) / 100 : null;
}

export function trend(values) {
  if (values.length < 4) return "not_enough";
  const h = values.length >> 1;
  const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const d = avg(values.slice(h)) - avg(values.slice(0, h));
  return d > 0.3 ? "up" : d < -0.3 ? "down" : "stable";
}
