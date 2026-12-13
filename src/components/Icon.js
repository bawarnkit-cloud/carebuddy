// ไอคอนชุดเดียวของ CareBuddy: เส้น 1.75px ปลายมน บนกริด 24×24 วาดขึ้นใหม่สำหรับโครงการนี้
// ทุกไอคอนเป็นของตกแต่ง (aria-hidden) — ข้อความข้าง ๆ เป็นตัวบอกความหมายเสมอ

const P = {
  home: "M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
  mood: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z M8.5 14c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2 M9 10h.01 M15 10h.01",
  assessment: "M8 4.5H6.5A1.5 1.5 0 0 0 5 6v13.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H16 M9 3h6v3H9z M9 13.5l2 2 4-4",
  chat: "M5.5 5h13A1.5 1.5 0 0 1 20 6.5v9a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 3.5V17h-1A1.5 1.5 0 0 1 4 15.5v-9A1.5 1.5 0 0 1 5.5 5z M8 10h8 M8 13h5",
  hand: "M8 11.5V6.75a1.25 1.25 0 0 1 2.5 0V11 M10.5 10.5v-5.25a1.25 1.25 0 0 1 2.5 0v5.25 M13 10.5V6.25a1.25 1.25 0 0 1 2.5 0V11 M15.5 11V8.75a1.25 1.25 0 0 1 2.5 0V14a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4.05-2.07l-2.6-3.6a1.3 1.3 0 0 1 2.02-1.62L8 13.8",
  summary: "M4 4v15.5a.5.5 0 0 0 .5.5H20 M7.5 15.5l3.5-4.5 3 2.5 4.5-6",
  help: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M6 6l3.5 3.5 M14.5 14.5 18 18 M18 6l-3.5 3.5 M9.5 14.5 6 18",
  phone: "M6 4h2.8a1 1 0 0 1 .95.68l1 3a1 1 0 0 1-.4 1.15L9 9.7a10 10 0 0 0 5.3 5.3l.87-1.35a1 1 0 0 1 1.15-.4l3 1a1 1 0 0 1 .68.95V18a2 2 0 0 1-2 2A15 15 0 0 1 4 6a2 2 0 0 1 2-2z",
  shield: "M12 3.5 5 6.2v5.3c0 4.3 2.9 7.6 7 9 4.1-1.4 7-4.7 7-9V6.2z M9 12l2 2 4-4",
  lock: "M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5z M8 10.5V8a4 4 0 0 1 8 0v2.5",
  user: "M12 12a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5z M5 20a7 7 0 0 1 14 0",
  logout: "M10 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H10 M15 8l4 4-4 4 M19 12H9.5",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  close: "M6 6l12 12 M18 6 6 18",
  arrowRight: "M5 12h14 M13 6l6 6-6 6",
  arrowLeft: "M19 12H5 M11 6l-6 6 6 6",
  chevronRight: "M9.5 6l6 6-6 6",
  chevronDown: "M6 9.5l6 6 6-6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  info: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z M12 11v5 M12 8h.01",
  alert: "M10.7 5.2a1.5 1.5 0 0 1 2.6 0l7.2 12.6A1.5 1.5 0 0 1 19.2 20H4.8a1.5 1.5 0 0 1-1.3-2.2z M12 10v4 M12 17h.01",
  leaf: "M5 19.5C5 11 10 6 19 4.5 18 13.5 13 18.5 5 19.5z M5 19.5l7.5-7.5",
  calendar: "M5.5 5.5h13A1.5 1.5 0 0 1 20 7v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5z M4 10h16 M8.5 3.5v4 M15.5 3.5v4",
  trash: "M4.5 7h15 M9.5 7V4.5h5V7 M6.5 7l.9 12.6A1.5 1.5 0 0 0 8.9 21h6.2a1.5 1.5 0 0 0 1.5-1.4L17.5 7 M10 11v6 M14 11v6",
  download: "M12 4v11 M7.5 10.5 12 15l4.5-4.5 M5 19.5h14",
  mic: "M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3z M6 11.5a6 6 0 0 0 12 0 M12 17.5v3",
  stop: "M8 6.5h8A1.5 1.5 0 0 1 17.5 8v8a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 16V8A1.5 1.5 0 0 1 8 6.5z",
  external: "M14 4.5h5.5V10 M19.5 4.5 11 13 M17 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 18.5v-10A1.5 1.5 0 0 1 5.5 7H10",
  book: "M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2z M12 6.5v13",
  card: "M5 6h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 6z M7.5 10.5h9 M7.5 14h5.5",
  camera: "M5 8h2.5l1.5-2h6l1.5 2H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 8z M12 16.25a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  image: "M5.5 4.5h13A1.5 1.5 0 0 1 20 6v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V6a1.5 1.5 0 0 1 1.5-1.5z M4 16l4.5-4.5 4 4 2.5-2.5L20 18 M15 9.5h.01",
  send: "M5 12 4 5l16 7-16 7z M5 12h7",
  edit: "M14.5 5.5l4 4L9 19H5v-4z M12.5 7.5l4 4",
  clock: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z M12 7.5V12l3 2",
  refresh: "M19.5 12a7.5 7.5 0 1 1-2.2-5.3 M19.5 4.5V8H16",
  settings: "M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  sparkline: "M3.5 13h3l2-5 3.5 9 2.5-6 1.5 2h4.5",
};

export function Icon({ name, size = 20, className = "", strokeWidth = 1.75, title }) {
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : "true"}
      role={title ? "img" : undefined}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <path d={P[name]} />
    </svg>
  );
}

// ใบหน้าอารมณ์ (วาดใหม่ ไม่ใช้ emoji เพื่อให้หน้าตาเหมือนกันทุกอุปกรณ์)
// สีพื้นของแต่ละอารมณ์เป็นโทนอ่อนที่ไม่สื่อว่าดีหรือไม่ดี — ความหมายมาจากข้อความกำกับเสมอ
const FACE = {
  great: { tint: "#F6E7C8", d: "M14.5 20.5q2.75-3 5.5 0 M28 20.5q2.75-3 5.5 0 M15 27h18a9 9 0 0 1-18 0z", fillMouth: true },
  happy: { tint: "#DDF3EA", d: "M18 20h.01 M30 20h.01 M16.5 28q7.5 6 15 0" },
  neutral: { tint: "#E8EDF2", d: "M18 20.5h.01 M30 20.5h.01 M18 30h12" },
  tired: { tint: "#E7E3F3", d: "M15 21.5q3 1.75 6 0 M27 21.5q3 1.75 6 0 M20 31.5q2-1.5 4 0t4 0" },
  stressed: { tint: "#F7E2D3", d: "M15.5 17.5l5 3-5 3 M32.5 17.5l-5 3 5 3 M16.5 31.5l2.5-2 2.5 2 2.5-2 2.5 2 2.5-2 2.5 2" },
  anxious: { tint: "#E1ECF8", d: "M15 16.5l4.5-1.75 M33 16.5l-4.5-1.75 M18 21.5h.01 M30 21.5h.01 M18 31.5q3-2.5 6 0t6 0" },
  sad: { tint: "#DCE6F4", d: "M18 20.5h.01 M30 20.5h.01 M18 32q6-5 12 0 M31.25 25q1.75 2.25 0 3.5-1.75-1.25 0-3.5z" },
  angry: { tint: "#F5DDD6", d: "M14.5 16.5l5.5 3 M33.5 16.5l-5.5 3 M18 22h.01 M30 22h.01 M18 31.5q6-3 12 0" },
};

export function MoodFace({ mood, size = 48, className = "" }) {
  const f = FACE[mood] || FACE.neutral;
  return (
    <svg className={`mood-face ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="19" fill={f.tint} stroke="#183047" strokeWidth="2" />
      <path d={f.d} fill={f.fillMouth ? "#183047" : "none"} stroke="#183047" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// เครื่องหมายแบรนด์: ดวงอาทิตย์ยามเช้าเหนือผิวน้ำนิ่ง ("พื้นที่พักใจ")
export function BrandMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false" className="brand-mark">
      <rect width="40" height="40" rx="11" fill="#17324D" />
      <path d="M11 21.5a9 9 0 0 1 18 0z" fill="#DDF3EA" />
      <path d="M9 25.5h22 M13 30h14" stroke="#7FD0BD" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

// ภาพตกแต่ง: เส้นผิวน้ำนิ่งและดวงอาทิตย์ยามเช้า (ไม่มีความหมาย — ซ่อนจากโปรแกรมอ่านหน้าจอ)
export function Horizon({ className = "" }) {
  return (
    <svg className={`horizon ${className}`} viewBox="0 0 560 240" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
      <circle cx="400" cy="132" r="74" fill="#F6EBD9" />
      <circle cx="400" cy="132" r="50" fill="#F9F1E4" />
      <rect x="0" y="132" width="560" height="108" fill="#FFFFFF" />
      <g strokeLinecap="round" fill="none">
        <path d="M150 132h390" stroke="#A9DCC7" strokeWidth="5" />
        <path d="M250 152h220" stroke="#C6E7DA" strokeWidth="5" />
        <path d="M110 152h96" stroke="#D5E3F3" strokeWidth="5" />
        <path d="M330 172h150" stroke="#D5E3F3" strokeWidth="5" />
        <path d="M200 172h80" stroke="#DDF3EA" strokeWidth="5" />
        <path d="M370 192h70" stroke="#DDF3EA" strokeWidth="5" />
        <path d="M280 192h50" stroke="#EAF2FC" strokeWidth="5" />
      </g>
    </svg>
  );
}

// ภาพตกแต่งขนาดเล็กสำหรับสถานะว่าง
export function StillWater({ className = "" }) {
  return (
    <svg className={`still-water ${className}`} width="96" height="56" viewBox="0 0 96 56" aria-hidden="true" focusable="false">
      <circle cx="48" cy="26" r="16" fill="#F6EBD9" />
      <rect x="0" y="26" width="96" height="30" fill="var(--surface, #fff)" />
      <g strokeLinecap="round" stroke="#A9DCC7" strokeWidth="3.5">
        <path d="M14 26h68" />
        <path d="M28 36h40" stroke="#D5E3F3" />
        <path d="M40 46h16" stroke="#DDF3EA" />
      </g>
    </svg>
  );
}
