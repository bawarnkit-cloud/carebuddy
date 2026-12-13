"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import HelpPanel, { HelpCard } from "@/components/HelpPanel";
import { Icon } from "@/components/Icon";
import { Notice, PageHeader } from "@/components/ui";
import { api } from "@/lib/client";
import { BANDS, INTRO, OPTIONS, QUESTIONS } from "@/lib/phq9";

const N = QUESTIONS.length;

function Intro({ onStart, user, consents }) {
  const saving = user && consents?.health_data;
  return (
    <div className="split">
      <section className="panel" aria-labelledby="intro-h">
        <h2 id="intro-h">ก่อนเริ่ม</h2>
        <ul className="facts" style={{ marginBottom: "var(--s-5)" }}>
          <li><Icon name="assessment" size={18} /><span>PHQ-9 เป็นแบบคัดกรองอาการซึมเศร้าเบื้องต้น ถามถึงช่วง 2 สัปดาห์ที่ผ่านมา มี {N} ข้อ ใช้เวลาประมาณ 3 นาที</span></li>
          <li><Icon name="info" size={18} /><span><strong>เป็นการคัดกรอง ไม่ใช่การวินิจฉัยโรค</strong> ผลช่วยให้รู้ว่าเมื่อไรควรคุยกับผู้เชี่ยวชาญ</span></li>
          <li><Icon name="edit" size={18} /><span>ย้อนกลับไปแก้คำตอบได้ทุกข้อ และตรวจคำตอบทั้งหมดก่อนดูผล</span></li>
          <li><Icon name="lock" size={18} /><span>{saving ? "ผลจะบันทึกลงประวัติในบัญชีของคุณ" : user ? "คุณยังไม่ได้ยินยอมให้เก็บข้อมูลสุขภาพ ผลจะไม่ถูกบันทึก" : "ทำได้โดยไม่ต้องเข้าสู่ระบบ ผลจะไม่ถูกบันทึก"}</span></li>
        </ul>
        {!user && <p className="hint">อยากเก็บผลไว้ดูย้อนหลัง? <Link href="/login?next=/assessment">เข้าสู่ระบบ</Link></p>}
        {user && !consents?.health_data && <p className="hint">เปลี่ยนความยินยอมได้ที่ <Link href="/settings">ความเป็นส่วนตัวและข้อมูล</Link></p>}
        <button type="button" className="btn btn-primary btn-lg" onClick={onStart}>เริ่มทำแบบประเมิน</button>
      </section>
      <aside className="stack">
        <Notice tone="warn">
          <p><strong>ถ้าตอนนี้คุณคิดทำร้ายตัวเอง</strong> ไม่ต้องทำแบบประเมินก่อน ติดต่อสายด่วน 1323 หรือดู <Link href="/help">ช่องทางขอความช่วยเหลือ</Link> ได้เลย</p>
        </Notice>
        <p className="fine">
          ข้อความภาษาไทยในระบบนี้เป็นฉบับแปลใช้งานของต้นแบบ ยังไม่ใช่ PHQ-9 ฉบับภาษาไทยที่ผ่านการตรวจสอบความตรง
          (Lotrakul et al., 2008) — ต้องแทนที่ก่อนเผยแพร่ใช้งานจริง • PHQ-9: Kroenke, Spitzer &amp; Williams (2001)
        </p>
      </aside>
    </div>
  );
}

function QuestionDots({ answers, current, onGo }) {
  return (
    <ol className="q-dots" aria-label="ข้อทั้งหมด">
      {answers.map((a, i) => (
        <li key={i}>
          <button type="button" className={`q-dot${a !== null ? " answered" : ""}`} aria-current={i === current ? "step" : undefined}
            onClick={() => onGo(i)} aria-label={`ข้อ ${i + 1} ${a !== null ? "ตอบแล้ว" : "ยังไม่ตอบ"}`}>
            {a !== null && i !== current ? <Icon name="check" size={16} /> : i + 1}
          </button>
        </li>
      ))}
    </ol>
  );
}

function Result({ result, onRestart, resultRef }) {
  const bandIndex = BANDS.findIndex((b) => b.key === result.severity);
  const band = BANDS[bandIndex];
  return (
    <div className="stack" ref={resultRef} tabIndex={-1}>
      {result.item9 > 0 && (
        <HelpPanel urgent id="help-urgent" lead={
          <p>คุณตอบว่ามีความคิดเรื่องการตายหรือทำร้ายตัวเอง <strong>ไม่ว่าคะแนนรวมจะเป็นเท่าไร เราอยากให้คุณคุยกับผู้เชี่ยวชาญเร็วที่สุด</strong> สายด่วน 1323 รับฟังได้ทั้งโทรและแชท ตลอด 24 ชั่วโมง</p>
        } />
      )}
      <div className={result.item9 > 0 ? "" : "split"} style={result.item9 > 0 ? { maxWidth: "48rem" } : undefined}>
        <section className="panel" aria-labelledby="result-h">
          <h2 id="result-h">ผลการคัดกรอง</h2>
          <p className="display" style={{ fontSize: "var(--fs-xl)", fontWeight: 650, color: "var(--navy)", lineHeight: 1.4, margin: 0 }}>{result.severityLabel}</p>
          <p className="muted">คะแนนรวม <span className="num" style={{ color: "var(--navy)", fontWeight: 600 }}>{result.total}</span> จาก 27 • อยู่ในช่วง {band.min}–{band.max} คะแนน</p>
          <div aria-hidden="true">
            <div className="scale">{BANDS.map((b, i) => <span key={b.key} className={`scale-seg${i === bandIndex ? " is-current" : ""}`} />)}</div>
            <div className="scale-labels">{BANDS.map((b, i) => <span key={b.key} className={i === bandIndex ? "is-current" : ""}>{b.min}–{b.max}</span>)}</div>
          </div>
          <h3 style={{ marginTop: "var(--s-5)" }}>คำแนะนำ</h3>
          <p>{result.advice}</p>
          {result.refer && <p>คะแนนตั้งแต่ 9 ขึ้นไป งานวิจัย PHQ-9 ฉบับภาษาไทยแนะนำให้พบผู้เชี่ยวชาญเพื่อประเมินเพิ่มเติม</p>}
          <p className="hint">ผลนี้เป็นการคัดกรองจากคำตอบของคุณในวันนี้ ไม่ใช่การวินิจฉัย ความรู้สึกเปลี่ยนได้ ทำซ้ำได้ในอีก 2 สัปดาห์</p>
          <details style={{ marginTop: "var(--s-3)" }}>
            <summary className="hint">ความหมายของแต่ละช่วงคะแนน</summary>
            <ul style={{ marginTop: "var(--s-2)" }}>{BANDS.map((b) => <li key={b.key}>{b.min}–{b.max} คะแนน: {b.label}</li>)}</ul>
          </details>
          <p className="fine" style={{ marginTop: "var(--s-4)" }}>
            <Icon name={result.saved ? "check" : "info"} size={16} /> {result.saved ? "บันทึกผลลงประวัติของคุณแล้ว" : "ผลนี้ไม่ได้ถูกบันทึก"}
          </p>
          <div className="row" style={{ marginTop: "var(--s-4)" }}>
            {result.saved && <Link href="/summary" className="btn btn-primary">ดูในสรุปสุขภาพใจ</Link>}
            <Link href="/chat" className={`btn ${result.saved ? "btn-secondary" : "btn-primary"}`}>เล่าความรู้สึกในห้องแชท</Link>
            <button type="button" className="btn btn-quiet" onClick={onRestart}>ทำแบบประเมินใหม่</button>
          </div>
        </section>
        {!(result.item9 > 0) && <HelpCard />}
      </div>
    </div>
  );
}

export default function AssessmentView() {
  const { user, consents } = useAuth();
  const [phase, setPhase] = useState("intro"); // intro | questions | review
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState(Array(N).fill(null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [showMissing, setShowMissing] = useState(false);
  const [result, setResult] = useState(null);
  const qRef = useRef(null);
  const reviewRef = useRef(null);
  const resultRef = useRef(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = result ? resultRef.current : phase === "review" ? reviewRef.current : qRef.current;
    el?.focus();
  }, [phase, current, result]);

  const set = (i, v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)));
  const missing = answers.map((a, i) => (a === null ? i : -1)).filter((i) => i >= 0);
  const go = (i) => { setCurrent(i); setPhase("questions"); };

  const submit = async () => {
    if (busy) return;
    if (missing.length) {
      setShowMissing(true);
      reviewRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setResult(await api("/api/assessment", { method: "POST", body: { answers } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setResult(null);
    setAnswers(Array(N).fill(null));
    setCurrent(0);
    setShowMissing(false);
    setPhase("intro");
  };

  return (
    <>
      <PageHeader title="แบบประเมินสุขภาพใจ (PHQ-9)">
        แบบคัดกรองภาวะซึมเศร้าเบื้องต้น {N} ข้อ ไม่ใช่การวินิจฉัยโรค
      </PageHeader>

      {result ? (
        <Result result={result} onRestart={restart} resultRef={resultRef} />
      ) : phase === "intro" ? (
        <Intro onStart={() => setPhase("questions")} user={user} consents={consents} />
      ) : phase === "questions" ? (
        <section className="panel" aria-labelledby="q-h" style={{ maxWidth: "48rem" }}>
          <div className="q-progress">
            <h2 id="q-h" ref={qRef} tabIndex={-1} style={{ margin: 0, fontSize: "var(--fs-base)" }}>ข้อ {current + 1} จาก {N}</h2>
            <span className="hint">ตอบแล้ว {N - missing.length} ข้อ</span>
          </div>
          <div style={{ marginTop: "var(--s-3)" }}><QuestionDots answers={answers} current={current} onGo={go} /></div>
          <p className="hint" style={{ margin: "var(--s-5) 0 0" }} id="q-intro">{INTRO}</p>
          <fieldset aria-describedby="q-intro">
            <legend className="q-text">{QUESTIONS[current]}</legend>
            <div className="answer-group">
              {OPTIONS.map((o, v) => (
                <label key={v} className="answer">
                  <input type="radio" name={`q${current}`} checked={answers[current] === v} onChange={() => set(current, v)} />
                  {o}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="q-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setCurrent((c) => c - 1)} disabled={current === 0}>
              <Icon name="arrowLeft" /> ข้อก่อนหน้า
            </button>
            {current < N - 1 ? (
              <button type="button" className="btn btn-primary" onClick={() => setCurrent((c) => c + 1)}>
                ข้อถัดไป <Icon name="arrowRight" />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => setPhase("review")}>ตรวจคำตอบ</button>
            )}
          </div>
          {current < N - 1 && missing.length === 0 && (
            <p style={{ marginTop: "var(--s-3)", textAlign: "right" }}>
              <button type="button" className="link-btn" onClick={() => setPhase("review")}>ตอบครบแล้ว ไปตรวจคำตอบ</button>
            </p>
          )}
        </section>
      ) : (
        <section className="panel" aria-labelledby="review-h" style={{ maxWidth: "48rem" }}>
          <h2 id="review-h" ref={reviewRef} tabIndex={-1}>ตรวจคำตอบก่อนดูผล</h2>
          {showMissing && missing.length > 0 && (
            <div className="error-summary" role="alert" style={{ marginBottom: "var(--s-4)" }}>
              <h3>ยังไม่ได้ตอบ {missing.length} ข้อ</h3>
              <ul>
                {missing.map((i) => (
                  <li key={i}><button type="button" className="link-btn" onClick={() => go(i)}>ข้อ {i + 1}: {QUESTIONS[i]}</button></li>
                ))}
              </ul>
            </div>
          )}
          <ol className="answer-list">
            {QUESTIONS.map((q, i) => (
              <li key={i}>
                <span className="num muted">{i + 1}</span>
                <div>
                  <div>{q}</div>
                  <div className={answers[i] === null ? "missing" : ""} style={{ fontWeight: 600, color: answers[i] === null ? undefined : "var(--navy)" }}>
                    {answers[i] === null ? "ยังไม่ได้ตอบ" : OPTIONS[answers[i]]}
                  </div>
                </div>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => go(i)}>
                  <Icon name="edit" size={18} /> แก้ไข<span className="sr-only"> ข้อ {i + 1}</span>
                </button>
              </li>
            ))}
          </ol>
          {error && <Notice tone="danger" role="alert"><p>คำนวณผลไม่สำเร็จ: {error} คำตอบยังอยู่ ลองอีกครั้งได้</p></Notice>}
          <div className="q-actions">
            <button type="button" className="btn btn-secondary" onClick={() => go(N - 1)}><Icon name="arrowLeft" /> กลับไปแก้ไข</button>
            <button type="button" className="btn btn-primary btn-lg" onClick={submit} disabled={busy} aria-busy={busy || undefined}>
              {busy ? "กำลังคำนวณ…" : "ดูผลประเมิน"}
            </button>
          </div>
          <p className="fine" style={{ marginTop: "var(--s-3)" }}>คะแนนคำนวณบนเซิร์ฟเวอร์จากคำตอบของคุณ</p>
        </section>
      )}
    </>
  );
}
