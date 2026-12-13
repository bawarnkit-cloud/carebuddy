"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import HelpPanel from "@/components/HelpPanel";
import ActivityCard from "@/components/ActivityCard";
import { Icon } from "@/components/Icon";
import { ErrorState, Loading, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { api, formatDate } from "@/lib/client";
import { ACTIVITIES, COMM_CARDS } from "@/lib/content";

const SignRecognizer = dynamic(() => import("@/components/SignRecognizer"), { ssr: false, loading: () => <Loading label="กำลังโหลดระบบทดลอง…" /> });
const LiveSignRecognizer = dynamic(() => import("@/components/LiveSignRecognizer"), { ssr: false, loading: () => <Loading label="กำลังโหลดระบบทดลอง…" /> });

const TRY_MODES = [
  { value: "live", label: "เรียลไทม์ (กล้อง)" },
  { value: "photo", label: "ภาพนิ่ง" },
];

function TrySign() {
  const [mode, setMode] = useState("live");
  return (
    <section aria-labelledby="try-h" className="stack">
      <h2 id="try-h">ทดลองจดจำท่ามือ</h2>
      <Segmented label="รูปแบบการจดจำ" options={TRY_MODES} value={mode} onChange={setMode} />
      {mode === "live" ? <LiveSignRecognizer /> : <SignRecognizer />}
    </section>
  );
}

const TABS = [
  { id: "cards", label: "การ์ดสื่อสาร", icon: "card" },
  { id: "lessons", label: "บทเรียนภาษามือ", icon: "book" },
  { id: "try", label: "ทดลองจดจำท่ามือ", icon: "hand" },
];

function Lessons() {
  const [s, setS] = useState({ loading: true });
  const load = () => {
    setS({ loading: true });
    api("/api/sign-videos").then((d) => setS({ data: d })).catch((e) => setS({ error: e }));
  };
  useEffect(load, []);
  if (s.loading) return <Skeleton lines={4} label="กำลังโหลดบทเรียน…" />;
  if (s.error) return <ErrorState error={s.error} onRetry={load} />;
  const { verified, planned } = s.data;
  const breathing = ACTIVITIES.find((a) => a.id === "breathing");
  return (
    <div className="stack-lg">
      {verified.length === 0 ? (
        <section className="panel panel-sky" aria-labelledby="status-h">
          <h2 id="status-h"><Icon name="clock" /> บทเรียนวิดีโอกำลังจัดทำ</h2>
          <p>ตอนนี้ยังไม่มีวิดีโอภาษามือไทยที่ผ่านการตรวจสอบ วิดีโอจะแสดงที่นี่หลังจากผู้เชี่ยวชาญภาษามือไทยตรวจความถูกต้องแล้วเท่านั้น
            และจะมีคำบรรยายภาษาไทยทุกเรื่อง</p>
        </section>
      ) : (
        <section aria-labelledby="videos-h">
          <h2 id="videos-h">บทเรียนที่ตรวจสอบแล้ว</h2>
          <div className="stack">
            {verified.map((v) => (
              <article key={v.id} className="panel" aria-labelledby={`v-${v.id}`}>
                <h3 id={`v-${v.id}`}>{v.title}</h3>
                <video controls preload="metadata" style={{ width: "100%", borderRadius: 12 }} aria-describedby={`tr-${v.id}`}>
                  <source src={v.videoUrl} />
                  <track kind="captions" src={v.captionsUrl} srcLang="th" label="ภาษาไทย" default />
                  เบราว์เซอร์ของคุณไม่รองรับการเล่นวิดีโอ
                </video>
                <details id={`tr-${v.id}`}>
                  <summary>อ่านคำบรรยายทั้งหมด</summary>
                  <p style={{ whiteSpace: "pre-wrap" }}>{v.transcript}</p>
                </details>
                <p className="fine">ตรวจสอบโดย {v.verifiedBy}{v.verifiedAt ? ` • ${formatDate(v.verifiedAt, false)}` : ""}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {planned.length > 0 && (
        <section aria-labelledby="planned-h">
          <h2 id="planned-h" style={{ fontSize: "var(--fs-md)" }}>หัวข้อที่วางแผนไว้</h2>
          <ul className="planned">
            {planned.map((p) => (
              <li key={p.id}>
                <div>
                  <div className="help-name">{p.title}</div>
                  <div className="hint">{p.summary}</div>
                </div>
                <span className="tag tag-line">ยังไม่เปิดให้ดู</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="text-h">
        <h2 id="text-h" style={{ fontSize: "var(--fs-md)" }}>อ่านเป็นข้อความได้ตอนนี้</h2>
        <div className="grid grid-2">
          {breathing && <ActivityCard activity={breathing} headingLevel={3} tone="sky" />}
          <div className="panel">
            <h3><Icon name="help" /> ขอความช่วยเหลือได้ที่ไหน</h3>
            <p>รวมช่องทางที่ใช้ข้อความหรือวิดีโอได้ เช่น แชทสายด่วน 1323 และแอป TTRS ที่มีล่ามภาษามือ</p>
            <Link href="/help" className="btn btn-secondary btn-sm">เปิดช่องทางขอความช่วยเหลือ</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function CommCards() {
  const [card, setCard] = useState(null);
  const [custom, setCustom] = useState("");
  const bigRef = useRef(null);
  const shown = custom.trim() || card;
  const fullscreen = () => bigRef.current?.requestFullscreen?.().catch(() => {});
  return (
    <div className="stack-lg">
      <section aria-labelledby="cards-h">
        <h2 id="cards-h">การ์ดสื่อสาร</h2>
        <p className="muted">แตะข้อความเพื่อแสดงเป็นตัวอักษรใหญ่ แล้วหันหน้าจอให้คนตรงหน้าอ่าน</p>
        <div className="comm-grid">
          {COMM_CARDS.map((c) => (
            <button key={c} type="button" className="comm-btn" aria-pressed={card === c && !custom}
              onClick={() => { setCard(c); setCustom(""); }}>
              {c}
            </button>
          ))}
        </div>
        <div className="field" style={{ marginTop: "var(--s-4)" }}>
          <label htmlFor="custom-card">หรือพิมพ์ข้อความของคุณเอง</label>
          <input id="custom-card" type="text" value={custom} maxLength={200} onChange={(e) => setCustom(e.target.value)} />
        </div>
      </section>
      {shown && (
        <section aria-label="ข้อความที่แสดงตัวใหญ่" className="stack">
          <div className="big-card" ref={bigRef} aria-live="polite">{shown}</div>
          <div className="row">
            <button type="button" className="btn btn-secondary" onClick={fullscreen}>แสดงเต็มจอ</button>
            <span className="fine">กด Esc เพื่อออกจากเต็มจอ</span>
          </div>
        </section>
      )}
      <HelpPanel headingLevel={2} id="cards-help" />
    </div>
  );
}

export default function SignLanguageView() {
  const [tab, setTab] = useState("cards");
  const tabRefs = useRef({});
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.id === h)) setTab(h);
  }, []);
  const onKey = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const map = { ArrowRight: (i + 1) % TABS.length, ArrowLeft: (i - 1 + TABS.length) % TABS.length, Home: 0, End: TABS.length - 1 };
    const n = map[e.key];
    if (n !== undefined) { e.preventDefault(); setTab(TABS[n].id); tabRefs.current[TABS[n].id]?.focus(); }
  };
  return (
    <>
      <PageHeader title="ภาษามือไทย">
        พื้นที่สำหรับผู้พิการทางการได้ยิน ทุกส่วนของ CareBuddy ใช้ได้ด้วยการพิมพ์ ไม่ต้องใช้เสียง
      </PageHeader>
      <div className="tabs" role="tablist" aria-label="เนื้อหาภาษามือไทย" onKeyDown={onKey}>
        {TABS.map((t) => (
          <button key={t.id} ref={(el) => (tabRefs.current[t.id] = el)} type="button" role="tab" id={`tab-${t.id}`}
            className="tab" aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}>
            <Icon name={t.icon} /> {t.label}
            {t.id === "try" && <span className="tag tag-line">ทดลอง</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === "lessons" && <Lessons />}
        {tab === "cards" && <CommCards />}
        {tab === "try" && <TrySign />}
      </div>
    </>
  );
}
