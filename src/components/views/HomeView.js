"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { HelpCard } from "@/components/HelpPanel";
import ActivityCard from "@/components/ActivityCard";
import { Horizon, Icon, MoodFace } from "@/components/Icon";
import { Skeleton } from "@/components/ui";
import { api, formatDate } from "@/lib/client";
import { ACTIVITIES, MENTAL_HEALTH_FACTS, MOODS, MOOD_BY_KEY, levelOf } from "@/lib/content";

const SHORTCUTS = [
  { href: "/assessment", icon: "assessment", title: "แบบประเมินสุขภาพใจ", desc: "คัดกรองเบื้องต้นด้วย PHQ-9 จำนวน 9 ข้อ ประมาณ 3 นาที" },
  { href: "/chat", icon: "chat", title: "ห้องแชท AI", desc: "พิมพ์เล่าความรู้สึก รับข้อมูลดูแลตนเอง ไม่ใช่ผู้เชี่ยวชาญ" },
  { href: "/summary", icon: "summary", title: "สรุปสุขภาพใจ", desc: "ประวัติอารมณ์และผลประเมินที่คุณบันทึกไว้" },
  { href: "/sign-language", icon: "hand", title: "ภาษามือไทย", desc: "การ์ดสื่อสารตัวอักษรใหญ่ และบทเรียนที่กำลังจัดทำ" },
];

function greetingNow() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "numeric", hour12: false }).format(new Date()));
  return h < 5 ? "สวัสดี" : h < 12 ? "สวัสดีตอนเช้า" : h < 17 ? "สวัสดีตอนบ่าย" : "สวัสดีตอนเย็น";
}

function Hero({ user }) {
  // คำนวณหลัง hydrate เพื่อไม่ให้ข้อความจาก build ไม่ตรงกับเวลาจริง
  const [greeting, setGreeting] = useState("สวัสดี");
  useEffect(() => setGreeting(greetingNow()), []);
  return (
    <section className="hero" aria-labelledby="hero-h">
      <Horizon />
      <p className="hero-greeting">{greeting}{user ? ` คุณ${user.displayName}` : ""}</p>
      <h1 id="hero-h">วันนี้คุณรู้สึกอย่างไร?</h1>
      <ul className="mood-grid" style={{ listStyle: "none", padding: 0, margin: 0 }} aria-label="เลือกอารมณ์เพื่อเริ่มเช็กอิน">
        {MOODS.map((m) => (
          <li key={m.key} style={{ margin: 0 }}>
            <Link href={`/mood?m=${m.key}`} className="mood-option" style={{ height: "100%" }}>
              <MoodFace mood={m.key} />
              <span><span className="sr-only">เช็กอินว่ารู้สึก</span>{m.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="hero-foot">
        <p className="hint" style={{ margin: 0 }}>เลือกหน้าที่ใกล้เคียงที่สุด แล้วค่อยบอกระดับความรู้สึกในขั้นถัดไป</p>
        <Link href="/chat" className="btn btn-quiet btn-sm"><Icon name="chat" size={18} /> อยากพิมพ์เล่ามากกว่า</Link>
      </div>
    </section>
  );
}

const TZ = "Asia/Bangkok";
const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));

/** 7 วันล่าสุด: แสดงอารมณ์ล่าสุดของแต่ละวันที่มีบันทึก วันที่ไม่มีบันทึกเป็นวงเส้นประจาง ๆ (ไม่นับ streak) */
function WeekStrip({ moods }) {
  const latest = new Map();
  for (const m of moods) {
    const k = dayKey(m.createdAt);
    if (!latest.has(k)) latest.set(k, m); // รายการเรียงจากใหม่ไปเก่า
  }
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5));
  const wd = new Intl.DateTimeFormat("th-TH", { timeZone: TZ, weekday: "short" });
  return (
    <ol className="week" aria-label="อารมณ์ที่บันทึกล่าสุดของแต่ละวัน 7 วันที่ผ่านมา">
      {days.map((d, i) => {
        const m = latest.get(dayKey(d));
        const label = i === 6 ? "วันนี้" : wd.format(d);
        return (
          <li key={i} className={i === 6 ? "today" : undefined}>
            {m ? <MoodFace mood={m.mood} size={32} /> : <span className="empty-day" aria-hidden="true" />}
            <span aria-hidden="true">{label}</span>
            <span className="sr-only">{label} {formatDate(d, false)}: {m ? MOOD_BY_KEY[m.mood]?.label : "ไม่มีบันทึก"}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Overview() {
  const { user, consents, loading } = useAuth();
  const [s, setS] = useState({ loading: true });
  useEffect(() => {
    if (!user) return;
    setS({ loading: true });
    Promise.all([
      api("/api/summary?days=7"),
      consents?.health_data ? api("/api/mood?days=30").catch(() => []) : Promise.resolve([]),
    ])
      .then(([sum, moods]) => setS({ sum, moods, last: moods[0] || null }))
      .catch((e) => setS({ error: e }));
  }, [user, consents?.health_data]);

  if (loading || (user && s.loading)) {
    return <section className="panel" aria-label="ภาพรวมของคุณ"><Skeleton lines={4} label="กำลังโหลดภาพรวม…" /></section>;
  }

  if (!user) {
    return (
      <section className="panel" aria-labelledby="ov-h">
        <h2 id="ov-h">พื้นที่ดูแลใจที่ใช้ได้ด้วยข้อความทั้งหมด</h2>
        <p className="muted">บันทึกอารมณ์ประจำวัน ทำแบบคัดกรองเบื้องต้น และดูแนวโน้มของตัวเอง ทุกอย่างพิมพ์ได้ ไม่ต้องใช้เสียง</p>
        <p className="muted">ข้อมูลเก็บในบัญชีของคุณเท่านั้น และเก็บเฉพาะเมื่อคุณยินยอม</p>
        <div className="row" style={{ marginTop: "var(--s-4)" }}>
          <Link href="/register" className="btn btn-primary">สร้างบัญชี</Link>
          <Link href="/login" className="btn btn-secondary">เข้าสู่ระบบ</Link>
        </div>
        <p className="fine" style={{ marginTop: "var(--s-3)" }}>ทำแบบประเมินและคุยในห้องแชทได้โดยไม่ต้องมีบัญชี แต่ระบบจะไม่บันทึกผล</p>
      </section>
    );
  }

  if (s.error) {
    return (
      <section className="panel" aria-labelledby="ov-h">
        <h2 id="ov-h">ภาพรวมของคุณ</h2>
        <p className="muted">โหลดภาพรวมไม่สำเร็จ ({s.error.message}) เช็กอินและใช้ส่วนอื่นได้ตามปกติ</p>
      </section>
    );
  }

  const { sum, last, moods } = s;
  const lastPhq = sum.assessments[sum.assessments.length - 1];
  const isNew = !last && sum.checkins === 0 && !lastPhq;

  if (isNew) {
    return (
      <section className="panel" aria-labelledby="ov-h">
        <h2 id="ov-h">เริ่มต้นใช้ CareBuddy</h2>
        <p className="muted">ยังไม่มีบันทึก เริ่มจากขั้นแรกได้เลย ทำทีละขั้นตามที่สะดวก</p>
        <ol className="onboard">
          <li>
            <div><strong>เช็กอินอารมณ์ครั้งแรก</strong><div className="hint">เลือกหน้าที่ตรงใจด้านบน ใช้เวลาไม่ถึงนาที</div></div>
          </li>
          <li>
            <div><strong>ทำแบบประเมิน PHQ-9 เมื่อพร้อม</strong><div className="hint">คัดกรองเบื้องต้น ไม่ใช่การวินิจฉัย <Link href="/assessment">เปิดแบบประเมิน</Link></div></div>
          </li>
          <li>
            <div><strong>กลับมาดูแนวโน้ม</strong><div className="hint">เมื่อบันทึกได้หลายวัน หน้าสรุปจะแสดงภาพรวมให้</div></div>
          </li>
        </ol>
        {!consents?.health_data && (
          <p className="fine" style={{ marginTop: "var(--s-4)" }}>
            ตอนนี้คุณยังไม่ได้ยินยอมให้เก็บข้อมูลสุขภาพ ระบบจะถามก่อนเมื่อคุณเริ่มเช็กอิน
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="panel" aria-labelledby="ov-h">
      <div className="section-head">
        <h2 id="ov-h">ล่าสุดของคุณ</h2>
        <Link href="/summary" className="hint">ดูสรุปทั้งหมด</Link>
      </div>
      {last ? (
        <div className="latest">
          <MoodFace mood={last.mood} size={56} />
          <div>
            <div className="entry-mood" style={{ fontSize: "var(--fs-md)" }}>{MOOD_BY_KEY[last.mood]?.label} <span className="hint">• {levelOf(last.intensity).name}</span></div>
            <div className="hint">เช็กอินล่าสุด {formatDate(last.createdAt)}</div>
          </div>
        </div>
      ) : (
        <p className="muted">ยังไม่มีเช็กอินใน 30 วันที่ผ่านมา</p>
      )}
      {consents?.health_data && <div style={{ marginTop: "var(--s-5)" }}><WeekStrip moods={moods} /></div>}
      <dl className="stats" style={{ marginTop: "var(--s-5)" }}>
        <div className="stat">
          <dt>เช็กอินใน 7 วันที่ผ่านมา</dt>
          <dd className="stat-value">{sum.checkins}<small>ครั้ง</small></dd>
        </div>
        <div className="stat">
          <dt>แบบประเมินครั้งล่าสุด</dt>
          <dd className="stat-value" style={{ fontSize: "var(--fs-md)" }}>{lastPhq ? formatDate(lastPhq.createdAt, false) : "ยังไม่เคยทำ"}</dd>
        </div>
      </dl>
      <p className="fine" style={{ marginTop: "var(--s-3)" }}>คะแนนแบบประเมินแสดงเฉพาะในหน้าสรุป เพื่อไม่ให้ปรากฏบนหน้าแรก</p>
    </section>
  );
}

export default function HomeView() {
  const { user } = useAuth();
  const [tip, setTip] = useState(null);
  useEffect(() => setTip(ACTIVITIES[new Date().getDate() % ACTIVITIES.length]), []);

  return (
    <div className="stack-lg">
      <Hero user={user} />

      <div className="split">
        <Overview />
        <HelpCard />
      </div>

      <div className="split split-even">
        <section aria-labelledby="sc-h">
          <h2 id="sc-h">ทำอะไรได้อีก</h2>
          <ul className="rows">
            {SHORTCUTS.map((f) => (
              <li key={f.href}>
                <Link href={f.href} className="row-link">
                  <span className="row-icon"><Icon name={f.icon} /></span>
                  <span>
                    <span className="row-title">{f.title}</span>
                    <span className="row-desc">{f.desc}</span>
                  </span>
                  <Icon name="chevronRight" className="chev" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="care-h">
          <h2 id="care-h">ดูแลใจวันนี้</h2>
          {tip ? <ActivityCard activity={tip} /> : <Skeleton lines={4} />}
          <ul className="facts" style={{ marginTop: "var(--s-4)" }}>
            {MENTAL_HEALTH_FACTS.map((f) => (
              <li key={f}><Icon name="leaf" size={18} /><span>{f}</span></li>
            ))}
          </ul>
          <p className="fine" style={{ marginTop: "var(--s-3)" }}>เนื้อหาทั่วไปเพื่อการดูแลตนเอง ไม่ใช่คำแนะนำทางการแพทย์</p>
        </section>
      </div>

    </div>
  );
}
