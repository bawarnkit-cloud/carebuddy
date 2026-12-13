"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import ConsentGate from "@/components/ConsentGate";
import HelpPanel from "@/components/HelpPanel";
import ActivityCard from "@/components/ActivityCard";
import { LineChart } from "@/components/Charts";
import { Icon, MoodFace } from "@/components/Icon";
import { EmptyState, ErrorState, Notice, PageHeader, Skeleton } from "@/components/ui";
import { api, formatDate } from "@/lib/client";
import { LEVELS, MOODS, MOOD_BY_KEY, VALENCE_TICKS, activitiesFor, levelOf } from "@/lib/content";
import { CHECKIN_MESSAGE } from "@/lib/safety";

const NOTE_MAX = 2000;

export function MoodOptions({ value, onChange, name = "mood", describedBy }) {
  return (
    <div className="mood-grid">
      {MOODS.map((m) => (
        <label key={m.key} className="mood-option">
          <input type="radio" name={name} value={m.key} checked={value === m.key} onChange={() => onChange(m.key)} id={`${name}-${m.key}`} />
          <MoodFace mood={m.key} />
          <span>{m.label}</span>
          <Icon name="check" size={16} className="check-mark" />
        </label>
      ))}
    </div>
  );
}

function LevelOptions({ value, onChange, describedBy }) {
  return (
    <div className="level-scale">
      {LEVELS.map((l, i) => (
        <label key={l.value} className="level">
          <input type="radio" name="level" value={l.value} checked={value === l.value} onChange={() => onChange(l.value)} id={`level-${l.value}`} />
          <span className="level-bars" aria-hidden="true">
            {LEVELS.map((_, j) => <i key={j} className={j <= i ? "on" : ""} />)}
          </span>
          <span className="level-text">
            <span className="level-name">{l.name}</span>
            <span className="level-desc">{l.desc}</span>
          </span>
          <Icon name="check" size={16} className="check-mark" />
        </label>
      ))}
    </div>
  );
}

function CheckinForm({ onSaved }) {
  const [mood, setMood] = useState("");
  const [level, setLevel] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErr, setFieldErr] = useState({});
  const [result, setResult] = useState(null);
  const resultRef = useRef(null);

  // เลือกอารมณ์มาจากหน้าหลักได้ (/mood?m=tired)
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("m");
    if (m && MOOD_BY_KEY[m]) setMood(m);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = {};
    if (!mood) errs.mood = "เลือกอารมณ์ที่ใกล้เคียงที่สุด 1 อย่าง";
    if (!level) errs.level = "เลือกระดับความรู้สึก";
    setFieldErr(errs);
    if (errs.mood) return document.getElementById(`mood-${MOODS[0].key}`)?.focus();
    if (errs.level) return document.getElementById(`level-${LEVELS[0].value}`)?.focus();
    setBusy(true);
    setError(null);
    try {
      const r = await api("/api/mood", { method: "POST", body: { mood, intensity: level, note } });
      setResult({ ...r, mood, level, at: new Date() });
      setMood("");
      setLevel(null);
      setNote("");
      onSaved();
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch (err) {
      // ไม่ล้างค่าที่กรอกไว้เมื่อบันทึกไม่สำเร็จ
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    const m = MOOD_BY_KEY[result.mood];
    // ใช้อารมณ์ที่ผู้ใช้เลือกเองก่อน ใช้ผลวิเคราะห์คำเฉพาะเมื่อเลือก "เฉยๆ"
    const focus = m.emotion !== "neutral" ? m.emotion : result.analysis?.emotion || m.emotion;
    return (
      <div className="stack">
        {result.risk === "high" && <HelpPanel urgent id="help-urgent" />}
        <section className="panel" ref={resultRef} tabIndex={-1} aria-labelledby="saved-h">
          <div className="latest">
            <MoodFace mood={result.mood} size={56} />
            <div>
              <h2 id="saved-h" style={{ marginBottom: 2 }}>บันทึกแล้ว</h2>
              <p className="muted">{m.label} • {levelOf(result.level).name} • {formatDate(result.at)}</p>
            </div>
          </div>
          <p style={{ marginTop: "var(--s-4)" }}>ขอบคุณที่แวะมาดูใจตัวเองวันนี้ บันทึกนี้อยู่ในบัญชีของคุณ และดูย้อนหลังได้ที่หน้าสรุป</p>
          {result.risk === "medium" && <Notice tone="warn"><p>{CHECKIN_MESSAGE}</p></Notice>}
          {result.analysis && (
            <div className="panel panel-sunk" style={{ marginTop: "var(--s-4)" }}>
              <h3>สิ่งที่ระบบอ่านได้จากข้อความ</h3>
              <dl className="review">
                <dt>อารมณ์ที่พบในคำ</dt><dd>{result.analysis.emotionLabel}</dd>
                <dt>น้ำเสียงโดยรวม</dt><dd>{result.analysis.sentimentLabel}</dd>
                {result.analysis.keywords.length > 0 && (<><dt>คำที่ระบบใช้</dt><dd style={{ fontWeight: 400 }}>{result.analysis.keywords.join(", ")}</dd></>)}
              </dl>
              <p className="fine" style={{ marginTop: "var(--s-3)" }}>
                ระบบวิเคราะห์คำแบบพจนานุกรม (ทดลอง) ไม่ใช่การประเมินสุขภาพจิต และอาจอ่านผิดได้ ความรู้สึกที่คุณเลือกเองสำคัญกว่าเสมอ
              </p>
            </div>
          )}
          <div className="row" style={{ marginTop: "var(--s-5)" }}>
            <button type="button" className="btn btn-secondary" onClick={() => setResult(null)}>เช็กอินอีกครั้ง</button>
            <Link href="/summary" className="btn btn-quiet">ดูสรุปสุขภาพใจ</Link>
          </div>
        </section>
        <section aria-labelledby="try-h">
          <h2 id="try-h" style={{ fontSize: "var(--fs-md)" }}>ถ้าอยากลองทำอะไรเล็ก ๆ ตอนนี้</h2>
          <div className="grid grid-2">
            {activitiesFor(focus).map((a) => <ActivityCard key={a.id} activity={a} headingLevel={3} />)}
          </div>
        </section>
      </div>
    );
  }

  const lv = LEVELS.find((l) => l.value === level);
  return (
    <form className="panel" onSubmit={submit} noValidate aria-labelledby="checkin-h">
      <h2 id="checkin-h" className="sr-only">บันทึกอารมณ์วันนี้</h2>

      <div className={`step${mood ? " is-done" : ""}`}>
        <span className="step-num" aria-hidden="true">{mood ? <Icon name="check" size={16} /> : 1}</span>
        <fieldset className="step-body" aria-describedby={fieldErr.mood ? "mood-err" : undefined}>
          <legend className="step-title">วันนี้คุณรู้สึกอย่างไร</legend>
          {fieldErr.mood && <p id="mood-err" className="field-error" style={{ marginBottom: "var(--s-2)" }}><Icon name="alert" size={18} /> {fieldErr.mood}</p>}
          <MoodOptions value={mood} onChange={(v) => { setMood(v); setFieldErr((f) => ({ ...f, mood: null })); }} />
        </fieldset>
      </div>

      <div className={`step${level ? " is-done" : ""}`}>
        <span className="step-num" aria-hidden="true">{level ? <Icon name="check" size={16} /> : 2}</span>
        <fieldset className="step-body" aria-describedby={fieldErr.level ? "level-err" : undefined}>
          <legend className="step-title">รู้สึก{mood ? MOOD_BY_KEY[mood].label : "แบบนี้"}มากแค่ไหน</legend>
          {fieldErr.level && <p id="level-err" className="field-error" style={{ marginBottom: "var(--s-2)" }}><Icon name="alert" size={18} /> {fieldErr.level}</p>}
          <LevelOptions value={level} onChange={(v) => { setLevel(v); setFieldErr((f) => ({ ...f, level: null })); }} />
        </fieldset>
      </div>

      <div className="step">
        <span className="step-num" aria-hidden="true">3</span>
        <div className="step-body field" style={{ marginBottom: 0 }}>
          <label htmlFor="note" className="step-title">อยากเล่าเพิ่มไหม <span className="opt">ไม่บังคับ</span></label>
          <textarea id="note" value={note} maxLength={NOTE_MAX} onChange={(e) => setNote(e.target.value)}
            placeholder="เช่น วันนี้งานเยอะ เลยเหนื่อยและเครียด" aria-describedby="note-hint note-count" />
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
            <span id="note-hint" className="hint" style={{ flex: "1 1 20rem" }}>
              ข้อความถูกเข้ารหัสก่อนบันทึก และระบบวิเคราะห์คำของ CareBuddy จะสะท้อนอารมณ์จากข้อความให้ดู (ไม่ส่งไปบริการภายนอก)
            </span>
            <span id="note-count" className="char-count">{note.length.toLocaleString("th-TH")} / {NOTE_MAX.toLocaleString("th-TH")}</span>
          </div>
        </div>
      </div>

      <div className="step">
        <span className="step-num" aria-hidden="true">4</span>
        <div className="step-body">
          <h3 className="step-title" style={{ marginBottom: "var(--s-3)" }}>ตรวจสอบก่อนบันทึก</h3>
          <dl className="review">
            <dt>อารมณ์</dt><dd>{mood ? MOOD_BY_KEY[mood].label : <span className="muted" style={{ fontWeight: 400 }}>ยังไม่ได้เลือก</span>}</dd>
            <dt>ระดับ</dt><dd>{lv ? lv.name : <span className="muted" style={{ fontWeight: 400 }}>ยังไม่ได้เลือก</span>}</dd>
            <dt>ข้อความ</dt><dd style={{ fontWeight: 400 }}>{note.trim() ? `มี (${note.trim().length.toLocaleString("th-TH")} ตัวอักษร)` : "ไม่มี"}</dd>
          </dl>
          <p className="fine" style={{ margin: "var(--s-3) 0 var(--s-4)" }}>
            ระบบจะเก็บอารมณ์ ระดับ เวลาที่บันทึก และข้อความ (ถ้ามี) ไว้ในบัญชีของคุณเท่านั้น ลบได้ทุกเมื่อที่ <Link href="/settings">ความเป็นส่วนตัวและข้อมูล</Link>
          </p>
          <div aria-live="assertive">{error && <Notice tone="danger"><p>บันทึกไม่สำเร็จ: {error}</p><p>ข้อมูลที่กรอกยังอยู่ ลองกดบันทึกอีกครั้งได้</p></Notice>}</div>
          <button className="btn btn-primary btn-lg" disabled={busy} aria-busy={busy || undefined}>
            {busy ? "กำลังบันทึก…" : "บันทึกเช็กอิน"}
          </button>
        </div>
      </div>
    </form>
  );
}

function History({ version }) {
  const [s, setS] = useState({ loading: true });
  const load = useCallback(() => {
    setS({ loading: true });
    api("/api/mood?days=14").then((d) => setS({ data: d })).catch((e) => setS({ error: e }));
  }, []);
  useEffect(load, [load, version]);

  if (s.loading) return <Skeleton lines={5} label="กำลังโหลดบันทึกล่าสุด…" />;
  if (s.error) return <ErrorState error={s.error} onRetry={load} />;
  if (!s.data.length) {
    return (
      <EmptyState title="ยังไม่มีบันทึกใน 14 วันนี้">
        เมื่อเช็กอินแล้ว บันทึกจะแสดงตรงนี้ และเมื่อมีอย่างน้อย 2 วันจะเห็นแนวโน้ม
      </EmptyState>
    );
  }

  const byDay = new Map();
  for (const r of [...s.data].reverse()) {
    const k = formatDate(r.createdAt, false);
    byDay.set(k, [...(byDay.get(k) || []), r.valence]);
  }
  const points = [...byDay.entries()].map(([x, v]) => ({ x, y: Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 }));
  return (
    <div className="stack">
      {points.length >= 2 ? (
        <section aria-labelledby="trend14-h">
          <h3 id="trend14-h">ระดับอารมณ์เฉลี่ยรายวัน</h3>
          <LineChart points={points} min={-2} max={2} height={200} label="กราฟระดับอารมณ์เฉลี่ยรายวัน 14 วันล่าสุด จากหนักใจ (−2) ถึงสบายใจ (+2)"
            yLabels={VALENCE_TICKS} valueLabel="ระดับเฉลี่ย (−2 หนักใจ ถึง +2 สบายใจ)" />
        </section>
      ) : (
        <p className="hint">มีบันทึกวันเดียว เช็กอินอีกวันเพื่อดูแนวโน้ม</p>
      )}
      <section aria-labelledby="recent-h">
        <h3 id="recent-h">บันทึกล่าสุด</h3>
        <ul className="entries">
          {s.data.slice(0, 6).map((r) => (
            <li key={r.id}>
              <MoodFace mood={r.mood} size={40} />
              <div>
                <div className="entry-head">
                  <span className="entry-mood">{MOOD_BY_KEY[r.mood]?.label}</span>
                  <span className="hint">{levelOf(r.intensity).name}</span>
                </div>
                <span className="fine entry-time">{formatDate(r.createdAt)}</span>
                {r.note && <p className="entry-note">{r.note}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function MoodView() {
  const [version, setVersion] = useState(0);
  const { user } = useAuth();
  return (
    <>
      <PageHeader title="เช็กอินอารมณ์">
        เลือกอารมณ์และระดับ จะเล่าเพิ่มหรือไม่ก็ได้ ใช้เวลาไม่ถึงนาที
      </PageHeader>
      <ConsentGate type="health_data" what="บันทึกอารมณ์และดูประวัติ">
        <div className="split">
          <CheckinForm onSaved={() => setVersion((v) => v + 1)} />
          <aside className="panel" aria-label="ประวัติอารมณ์ 14 วัน">
            <div className="section-head">
              <h2 style={{ fontSize: "var(--fs-md)" }}>14 วันที่ผ่านมา</h2>
              <Link href="/summary" className="hint">ดูสรุปทั้งหมด</Link>
            </div>
            {user && <History version={version} />}
          </aside>
        </div>
      </ConsentGate>
    </>
  );
}
