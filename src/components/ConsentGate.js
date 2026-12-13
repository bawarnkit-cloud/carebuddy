"use client";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { api } from "@/lib/client";
import { CONSENT_TYPES } from "@/lib/content";
import { Loading, LoginPrompt, Notice } from "./ui";
import { Icon } from "./Icon";

/** แสดง children เมื่อผู้ใช้ล็อกอินและยินยอมประเภท `type` แล้วเท่านั้น */
export default function ConsentGate({ type, what, next, children }) {
  const { user, consents, loading, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  if (loading) return <Loading />;
  if (!user) return <div className="panel"><LoginPrompt what={what} next={next} /></div>;
  if (consents?.[type]) return children;

  const grant = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api("/api/consent", { method: "POST", body: { type, granted: true } });
      await refresh();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  const c = CONSENT_TYPES[type];
  return (
    <section className="panel" aria-labelledby="consent-gate-h" style={{ maxWidth: "40rem" }}>
      <Icon name="shield" size={28} className="state-icon" />
      <h2 id="consent-gate-h" style={{ marginTop: "var(--s-2)" }}>ขอความยินยอมก่อน: {c.title}</h2>
      <p>{c.detail}</p>
      <p className="hint">ถ้าไม่ยินยอม ระบบจะไม่เก็บข้อมูลนี้ คุณถอนความยินยอมและลบข้อมูลได้ทุกเมื่อที่ <Link href="/settings">ความเป็นส่วนตัวและข้อมูล</Link></p>
      {err && <Notice tone="danger" role="alert">{err}</Notice>}
      <button type="button" className="btn btn-primary" onClick={grant} disabled={busy} aria-busy={busy || undefined}>
        {busy ? "กำลังบันทึก…" : "ยินยอมและเริ่มใช้งาน"}
      </button>
    </section>
  );
}
