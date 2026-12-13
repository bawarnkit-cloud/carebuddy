"use client";
// ข้อมูลของฉัน: จัดการความยินยอม ดาวน์โหลดข้อมูล ลบข้อมูล/บัญชี (PDPA)
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { api } from "@/lib/client";
import { CONSENT_TYPES, CONSENT_VERSION } from "@/lib/content";
import { ConfirmDialog, Notice } from "./ui";
import { Icon } from "./Icon";

const SCOPE = {
  data: {
    title: "ลบข้อมูลสุขภาพทั้งหมด",
    removes: "บันทึกอารมณ์และข้อความบันทึก ผลแบบประเมิน PHQ-9 ประวัติแชทที่บันทึกไว้ และค่าที่วัดจากเสียง",
    keeps: "บัญชีของคุณ และประวัติการให้หรือถอนความยินยอม (เก็บไว้เป็นหลักฐานการยินยอม)",
    confirm: "ลบข้อมูลสุขภาพ",
  },
  account: {
    title: "ลบบัญชี",
    removes: "บัญชี ข้อมูลสุขภาพทั้งหมด และประวัติความยินยอม แล้วออกจากระบบ",
    keeps: null,
    confirm: "ลบบัญชีถาวร",
  },
};

export default function MyDataPanel() {
  const { consents, refresh } = useAuth();
  const router = useRouter();
  const [msg, setMsg] = useState(null);
  const [pending, setPending] = useState(null);
  const [pw, setPw] = useState("");
  const [pwError, setPwError] = useState(null);
  const [scope, setScope] = useState(null);
  const [busy, setBusy] = useState(false);

  const toggle = async (type, granted) => {
    setMsg(null);
    setPending(type);
    try {
      await api("/api/consent", { method: "POST", body: { type, granted } });
      await refresh();
      setMsg({
        tone: "ok",
        text: granted
          ? `ให้ความยินยอม "${CONSENT_TYPES[type].title}" แล้ว`
          : `ถอนความยินยอม "${CONSENT_TYPES[type].title}" แล้ว ระบบจะไม่เก็บข้อมูลประเภทนี้เพิ่ม ข้อมูลเดิมยังอยู่จนกว่าคุณจะลบ`,
      });
    } catch (e) {
      setMsg({ tone: "danger", text: e.message });
    } finally {
      setPending(null);
    }
  };

  const closeDialog = () => {
    setScope(null);
    setPw("");
    setPwError(null);
  };

  const remove = async () => {
    setBusy(true);
    setPwError(null);
    try {
      await api("/api/account", { method: "DELETE", body: { scope, password: pw } });
      if (scope === "account") {
        await refresh();
        router.push("/");
        return;
      }
      closeDialog();
      setMsg({ tone: "ok", text: "ลบข้อมูลสุขภาพทั้งหมดแล้ว" });
      router.refresh();
      window.dispatchEvent(new Event("cb-data-changed"));
    } catch (err) {
      setPwError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const s = scope ? SCOPE[scope] : null;

  return (
    <div className="stack-lg">
      <div aria-live="polite">{msg && <Notice tone={msg.tone}>{msg.text}</Notice>}</div>

      <section aria-labelledby="consent-h">
        <div className="section-head">
          <h2 id="consent-h">ความยินยอม</h2>
          <span className="fine">นโยบายเวอร์ชัน {CONSENT_VERSION}</span>
        </div>
        <p className="hint">แต่ละข้อแยกกัน เลือกเฉพาะที่ต้องการได้ และเปลี่ยนได้ทุกเมื่อ ระบบบันทึกทุกครั้งที่คุณเปลี่ยน</p>
        {Object.entries(CONSENT_TYPES).map(([type, c]) => (
          <div key={type} className="check">
            <input type="checkbox" id={`c-${type}`} checked={Boolean(consents?.[type])} disabled={pending === type}
              onChange={(e) => toggle(type, e.target.checked)} aria-describedby={`c-${type}-d`} />
            <div>
              <label htmlFor={`c-${type}`}>{c.title}</label>
              <div id={`c-${type}-d`} className="hint">{c.detail}</div>
              {pending === type && <div className="fine" role="status">กำลังบันทึก…</div>}
            </div>
          </div>
        ))}
      </section>

      <section aria-labelledby="export-h">
        <h2 id="export-h">ดาวน์โหลดข้อมูลของฉัน</h2>
        <p className="hint">ไฟล์ JSON ที่มีบันทึกอารมณ์ ผลประเมิน ประวัติแชท ค่าเสียง และประวัติความยินยอมทั้งหมดของบัญชีนี้ (ถอดรหัสแล้ว เก็บไฟล์ไว้ในที่ปลอดภัย)</p>
        <a className="btn btn-secondary" href="/api/account" download>
          <Icon name="download" /> ดาวน์โหลดข้อมูล (JSON)
        </a>
      </section>

      <section aria-labelledby="delete-h">
        <h2 id="delete-h">ลบข้อมูล</h2>
        <p className="hint">การลบย้อนกลับไม่ได้ ระบบจะถามรหัสผ่านอีกครั้งก่อนลบ</p>
        <div className="row">
          <button type="button" className="btn btn-danger-quiet" onClick={() => setScope("data")}>
            <Icon name="trash" /> ลบข้อมูลสุขภาพทั้งหมด
          </button>
          <button type="button" className="btn btn-danger-quiet" onClick={() => setScope("account")}>
            <Icon name="trash" /> ลบบัญชี
          </button>
        </div>
      </section>

      <ConfirmDialog open={Boolean(scope)} title={s ? `${s.title}?` : ""} confirmLabel={s?.confirm} busy={busy}
        confirmDisabled={!pw} onCancel={closeDialog} onConfirm={remove}>
        {s && (
          <>
            <dl className="review" style={{ marginBottom: "var(--s-4)" }}>
              <dt>สิ่งที่จะถูกลบ</dt>
              <dd style={{ fontWeight: 400 }}>{s.removes}</dd>
              {s.keeps && (<><dt>สิ่งที่ยังอยู่</dt><dd style={{ fontWeight: 400 }}>{s.keeps}</dd></>)}
            </dl>
            <p className="hint">
              ข้อมูลถูกลบจากฐานข้อมูลของระบบทันที หากผู้ดูแลระบบมีสำเนาสำรอง (backup) ข้อมูลในสำเนานั้นจะหมดไปตามรอบการเก็บสำเนา ไม่ได้ลบทันที
            </p>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="confirm-pw">ยืนยันด้วยรหัสผ่าน</label>
              <input id="confirm-pw" type="password" autoComplete="current-password" value={pw}
                onChange={(e) => setPw(e.target.value)} aria-invalid={pwError ? true : undefined}
                aria-describedby={pwError ? "confirm-pw-err" : undefined} />
              {pwError && <p id="confirm-pw-err" className="field-error" role="alert"><Icon name="alert" size={18} /> {pwError}</p>}
            </div>
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
