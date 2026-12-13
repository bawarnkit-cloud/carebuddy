"use client";
// กราฟ SVG ที่เข้าถึงได้: มีชื่อกราฟสำหรับโปรแกรมอ่านหน้าจอ และตารางข้อมูลเทียบเท่าเสมอ
import { useId } from "react";

export function LineChart({ points, min, max, label, yLabels, height = 220, formatX = (x) => x, formatY = (y) => y, valueLabel = "ค่า", xLabel = "วันที่" }) {
  const id = useId();
  if (!points.length) return null;
  const W = 640, H = height, P = { l: 64, r: 16, t: 14, b: 30 };
  const lo = min ?? Math.min(...points.map((p) => p.y));
  const hi = max ?? Math.max(...points.map((p) => p.y));
  const span = hi - lo || 1;
  const x = (i) => P.l + (points.length === 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (points.length - 1));
  const y = (v) => P.t + ((hi - v) * (H - P.t - P.b)) / span;
  const ticks = yLabels || [lo, (lo + hi) / 2, hi].map((v) => ({ v, t: String(Math.round(v * 10) / 10) }));
  const step = Math.ceil(points.length / 6);
  const line = points.map((p, i) => `${x(i)},${y(p.y)}`).join(" ");
  const area = `M${x(0)},${y(lo)} L${line.replaceAll(" ", " L")} L${x(points.length - 1)},${y(lo)} Z`;
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-t`}>
        <title id={`${id}-t`}>{label}</title>
        {ticks.map((t) => (
          <g key={t.v}>
            <line className="chart-grid" x1={P.l} x2={W - P.r} y1={y(t.v)} y2={y(t.v)} strokeDasharray="3 5" />
            <text className="chart-axis" x={P.l - 10} y={y(t.v) + 4} textAnchor="end">{t.t}</text>
          </g>
        ))}
        {points.length > 1 && <path className="chart-area" d={area} />}
        {points.length > 1 && <polyline className="chart-line" fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={line} />}
        {points.map((p, i) => (
          <circle key={i} className="chart-dot" cx={x(i)} cy={y(p.y)} r="4.5" strokeWidth="2.5" />
        ))}
        {points.map((p, i) =>
          i % step === 0 || i === points.length - 1 ? (
            <text key={"x" + i} className="chart-axis" x={x(i)} y={H - 6} textAnchor="middle">{formatX(p.x)}</text>
          ) : null
        )}
      </svg>
      <details>
        <summary>ดูข้อมูลเป็นตาราง</summary>
        <div className="table-wrap">
          <table>
            <caption className="sr-only">{label}</caption>
            <thead><tr><th scope="col">{xLabel}</th><th scope="col">{valueLabel}</th></tr></thead>
            <tbody>{points.map((p, i) => <tr key={i}><td>{formatX(p.x)}</td><td>{formatY(p.y)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** แถบแนวนอน: ข้อความและตัวเลขอยู่ในรายการเสมอ แถบเป็นเพียงภาพประกอบ */
export function BarList({ items, label, unit = "ครั้ง" }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="rows" aria-label={label} style={{ borderTop: 0 }}>
      {items.map((i) => (
        <li key={i.key || i.label} className="bar-row" style={{ borderTop: 0 }}>
          <span className="bar-label">{i.icon}{i.label}</span>
          <span className="bar-track" aria-hidden="true">
            <span className="bar-fill" style={{ width: `${(i.value / max) * 100}%`, display: "block" }} />
          </span>
          <span className="bar-value">{i.value}<span className="sr-only"> {unit}</span></span>
        </li>
      ))}
    </ul>
  );
}
