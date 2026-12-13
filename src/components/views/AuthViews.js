"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Icon } from "@/components/Icon";
import { Notice, PageHeader } from "@/components/ui";
import { api, safeNext } from "@/lib/client";
import { CONSENT_TYPES } from "@/lib/content";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function useNext(fallback) {
  const [next, setNext] = useState(fallback);
  useEffect(() => setNext(safeNext(new URLSearchParams(window.location.search).get("next"), fallback)), [fallback]);
  return next;
}

function FieldError({ id, children }) {
  if (!children) return null;
  return <p id={id} className="field-error"><Icon name="alert" size={18} /> {children}</p>;
}

export function LoginView() {
  const router = useRouter();
  const { refresh } = useAuth();
  const next = useNext("/");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/login", { method: "POST", body: form });
      await refresh();
      router.push(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const nq = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="auth">
      <div className="auth-form">
        <PageHeader title="เข้าสู่ระบบ">กลับมาดูบันทึกและแนวโน้มของคุณ</PageHeader>
        <form className="panel" onSubmit={submit} noValidate>
          <div aria-live="assertive">{error && <Notice tone="danger"><p>{error}</p></Notice>}</div>
          <div className="field">
            <label htmlFor="email">อีเมล</label>
            <input id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="password">รหัสผ่าน</label>
            <input id="password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy} aria-busy={busy || undefined}>{busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</button>
          <p style={{ marginTop: "var(--s-4)" }}>ยังไม่มีบัญชี? <Link href={`/register${nq}`}>สร้างบัญชี</Link></p>
        </form>
      </div>
      <aside className="auth-aside">
        <h2>ไม่ต้องมีบัญชีก็ใช้ได้บางส่วน</h2>
        <p className="muted">ห้องแชท แบบประเมิน การ์ดสื่อสาร และช่องทางขอความช่วยเหลือ ใช้ได้โดยไม่ต้องเข้าสู่ระบบ แต่ระบบจะไม่บันทึกอะไรไว้</p>
        <Link href="/help" className="btn btn-secondary"><Icon name="help" /> ช่องทางขอความช่วยเหลือ</Link>
      </aside>
    </div>
  );
}

export function RegisterView() {
  const router = useRouter();
  const { refresh } = useAuth();
  const next = useNext("/mood");
  const [form, setForm] = useState({ displayName: "", email: "", password: "" });
  // ไม่ติ๊กความยินยอมใด ๆ ไว้ล่วงหน้า ผู้ใช้เลือกเอง
  const [consents, setConsents] = useState({ health_data: false, chat_history: false, voice_data: false });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errs, setErrs] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.displayName.trim()) e.displayName = "กรอกชื่อที่ใช้แสดง (ชื่อเล่นก็ได้)";
    if (!EMAIL_RE.test(form.email.trim())) e.email = "กรอกอีเมลให้ถูกรูปแบบ เช่น name@example.com";
    if (form.password.length < 8) e.password = "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร";
    else if (form.password.length > 128) e.password = "รหัสผ่านยาวได้ไม่เกิน 128 ตัวอักษร";
    if (!acceptTerms) e.terms = "อ่านและยอมรับนโยบายความเป็นส่วนตัวก่อนสร้างบัญชี";
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (busy) return;
    const e = validate();
    setErrs(e);
    const firstBad = ["displayName", "email", "password", "terms"].find((k) => e[k]);
    if (firstBad) return document.getElementById(firstBad)?.focus();
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/register", { method: "POST", body: { ...form, consents, acceptTerms } });
      await refresh();
      router.push(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const field = (k) => ({ "aria-invalid": errs[k] ? true : undefined, "aria-describedby": [errs[k] && `${k}-err`, k === "password" && "password-hint", k === "displayName" && "displayName-hint"].filter(Boolean).join(" ") || undefined });
  const nq = next !== "/mood" ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="auth">
      <div className="auth-form">
        <PageHeader title="สร้างบัญชี">เพื่อบันทึกอารมณ์ ผลประเมิน และดูแนวโน้มของคุณเอง</PageHeader>
        <form className="panel" onSubmit={submit} noValidate>
          <div aria-live="assertive">{error && <Notice tone="danger"><p>สร้างบัญชีไม่สำเร็จ: {error}</p></Notice>}</div>
          <div className="field">
            <label htmlFor="displayName">ชื่อที่ใช้แสดง</label>
            <input id="displayName" type="text" autoComplete="nickname" required maxLength={100} value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })} {...field("displayName")} />
            <span id="displayName-hint" className="hint">ชื่อเล่นก็ได้ ไม่ต้องเป็นชื่อจริง</span>
            <FieldError id="displayName-err">{errs.displayName}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="email">อีเมล</label>
            <input id="email" type="email" autoComplete="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} {...field("email")} />
            <FieldError id="email-err">{errs.email}</FieldError>
          </div>
          <div className="field">
            <label htmlFor="password">รหัสผ่าน</label>
            <input id="password" type="password" autoComplete="new-password" required minLength={8} value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} {...field("password")} />
            <span id="password-hint" className="hint">อย่างน้อย 8 ตัวอักษร</span>
            <FieldError id="password-err">{errs.password}</FieldError>
          </div>

          <fieldset className="field">
            <legend>เลือกข้อมูลที่ยินยอมให้เก็บ</legend>
            <p className="hint" style={{ marginTop: 0 }}>ไม่บังคับทุกข้อ ไม่เลือกก็สร้างบัญชีได้ ระบบจะถามอีกครั้งเมื่อคุณใช้ส่วนที่ต้องเก็บข้อมูล และเปลี่ยนได้ทุกเมื่อ</p>
            {Object.entries(CONSENT_TYPES).map(([type, c]) => (
              <div key={type} className="check">
                <input type="checkbox" id={`r-${type}`} checked={consents[type]} onChange={(e) => setConsents({ ...consents, [type]: e.target.checked })} aria-describedby={`r-${type}-d`} />
                <div>
                  <label htmlFor={`r-${type}`}>{c.title} <span className="check-optional">ไม่บังคับ</span></label>
                  <div id={`r-${type}-d`} className="hint">{c.detail}</div>
                </div>
              </div>
            ))}
          </fieldset>

          <details className="panel panel-sunk" style={{ marginBottom: "var(--s-4)" }}>
            <summary><strong>นโยบายความเป็นส่วนตัว (สรุป)</strong></summary>
            <ul style={{ marginTop: "var(--s-3)" }}>
              <li>เก็บเฉพาะข้อมูลที่คุณยินยอม เพื่อแสดงประวัติและแนวโน้มให้คุณเท่านั้น</li>
              <li>ข้อความบันทึกอารมณ์และแชทถูกเข้ารหัส (AES-256) รหัสผ่านเก็บเป็นค่าแฮช (bcrypt)</li>
              <li>ข้อมูลของคุณเข้าถึงได้เฉพาะบัญชีของคุณ ไม่เปิดเผยหรือขายให้ผู้อื่น</li>
              <li>เมื่อเปิดใช้ AI แชทบอท ข้อความแชทจะถูกส่งไปประมวลผลที่ผู้ให้บริการ LLM</li>
              <li>คุณดาวน์โหลด ถอนความยินยอม หรือลบข้อมูลและบัญชีได้ทุกเมื่อ ตามหลัก PDPA</li>
            </ul>
          </details>
          <div className="check" style={errs.terms ? { borderColor: "var(--danger-fill)" } : undefined}>
            <input type="checkbox" id="terms" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)}
              aria-invalid={errs.terms ? true : undefined} aria-describedby={errs.terms ? "terms-err" : undefined} />
            <label htmlFor="terms">ฉันอ่านและยอมรับนโยบายความเป็นส่วนตัว และเข้าใจว่า CareBuddy ไม่ใช่เครื่องมือวินิจฉัยโรคและไม่ใช่บริการฉุกเฉิน</label>
          </div>
          <div style={{ margin: "var(--s-2) 0 var(--s-4)" }}><FieldError id="terms-err">{errs.terms}</FieldError></div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy} aria-busy={busy || undefined}>{busy ? "กำลังสร้างบัญชี…" : "สร้างบัญชี"}</button>
          <p style={{ marginTop: "var(--s-4)" }}>มีบัญชีแล้ว? <Link href={`/login${nq}`}>เข้าสู่ระบบ</Link></p>
        </form>
      </div>
      <aside className="auth-aside">
        <h2>สิ่งที่ควรรู้ก่อนเริ่ม</h2>
        <ul className="facts">
          <li><Icon name="info" size={18} /><span>CareBuddy ช่วยสำรวจและดูแลใจเบื้องต้น ไม่ใช่การวินิจฉัยหรือการรักษา</span></li>
          <li><Icon name="lock" size={18} /><span>คุณเลือกเองว่าจะให้เก็บอะไร และลบได้ทุกเมื่อ</span></li>
          <li><Icon name="help" size={18} /><span>ถ้าอยู่ในอันตรายตอนนี้ โทร 1669 หรือดู <Link href="/help">ช่องทางขอความช่วยเหลือ</Link></span></li>
        </ul>
      </aside>
    </div>
  );
}
