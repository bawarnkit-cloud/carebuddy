"use client";
// คอมโพเนนต์พื้นฐาน: หัวหน้า, พื้นผิว, ข้อความแจ้ง, สถานะ Loading / Error / Empty, กล่องยืนยัน
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon, StillWater } from "./Icon";

export function PageHeader({ title, children, actions }) {
  return (
    <header className={`page-header${actions ? " page-header-row" : ""}`}>
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {actions}
    </header>
  );
}

export function Card({ title, children, tone, as: Tag = "section", headingLevel = 2, className = "", ...rest }) {
  const H = `h${headingLevel}`;
  const toneClass = tone ? ` panel-${tone}` : "";
  return (
    <Tag className={`panel${toneClass} ${className}`} {...rest}>
      {title && <H>{title}</H>}
      {children}
    </Tag>
  );
}

const NOTICE_ICON = { info: "info", warn: "alert", danger: "help", ok: "check" };
export function Notice({ tone = "info", children, role, className = "" }) {
  return (
    <div className={`notice notice-${tone} ${className}`} role={role}>
      <Icon name={NOTICE_ICON[tone]} />
      <div>{children}</div>
    </div>
  );
}

export function Loading({ label = "กำลังโหลดข้อมูล…" }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/** โครงร่างขณะโหลด: ใช้แทนพื้นที่ที่จะมีข้อความ เพื่อไม่ให้หน้ากระโดด */
export function Skeleton({ lines = 3, label = "กำลังโหลดข้อมูล…" }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="skeleton skeleton-text" style={{ width: `${[92, 76, 58, 84][i % 4]}%` }} aria-hidden="true" />
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "โหลดข้อมูลไม่สำเร็จ" }) {
  return (
    <div className="state" role="alert">
      <Icon name="alert" size={28} className="state-icon" />
      <p className="state-title">{title}</p>
      <p>{error?.message || "เกิดข้อผิดพลาด"}</p>
      {onRetry && (
        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            <Icon name="refresh" /> ลองโหลดอีกครั้ง
          </button>
        </div>
      )}
    </div>
  );
}

export function EmptyState({ title, children, action, art = true, align = "center" }) {
  return (
    <div className={`state${align === "left" ? " state-left" : ""}`}>
      {art && <StillWater />}
      {title && <p className="state-title">{title}</p>}
      {children && <p>{children}</p>}
      {action && <div className="row">{action}</div>}
    </div>
  );
}

export function Disclaimer({ compact = false }) {
  if (compact) {
    return (
      <p className="fine">
        CareBuddy ไม่ใช่เครื่องมือวินิจฉัยโรค ไม่ทดแทนแพทย์หรือนักจิตวิทยา และไม่ใช่บริการฉุกเฉิน
      </p>
    );
  }
  return (
    <Notice tone="info">
      <p>
        <strong>CareBuddy ไม่ใช่เครื่องมือวินิจฉัยโรค</strong> ไม่ทดแทนแพทย์ จิตแพทย์ หรือนักจิตวิทยา และไม่ใช่บริการฉุกเฉิน
        ใช้เพื่อสำรวจและดูแลใจเบื้องต้นเท่านั้น
      </p>
    </Notice>
  );
}

export function LoginPrompt({ what = "บันทึกและดูประวัติ", next }) {
  // กลับมาหน้าเดิมหลังเข้าสู่ระบบ (ค่าเริ่มต้น = หน้าปัจจุบัน รวม query เช่น /mood?m=tired)
  const [here, setHere] = useState(next || "");
  useEffect(() => {
    if (!next) setHere(window.location.pathname + window.location.search);
  }, [next]);
  const q = here && here !== "/" ? `?next=${encodeURIComponent(here)}` : "";
  return (
    <EmptyState
      title={`เข้าสู่ระบบเพื่อ${what}`}
      action={
        <>
          <Link className="btn btn-primary" href={`/login${q}`}>เข้าสู่ระบบ</Link>
          <Link className="btn btn-secondary" href={`/register${q}`}>สร้างบัญชี</Link>
        </>
      }
    >
      ข้อมูลสุขภาพใจเป็นข้อมูลส่วนตัว จึงเก็บไว้ในบัญชีของคุณเท่านั้น และเก็บเฉพาะเมื่อคุณยินยอม
    </EmptyState>
  );
}

/**
 * กล่องยืนยันก่อนทำสิ่งที่ย้อนกลับไม่ได้ ใช้ <dialog> ของเบราว์เซอร์
 * (ย้ายโฟกัสเข้า-ออกให้เอง กด Esc เพื่อปิดได้)
 */
export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel = "ยกเลิก", tone = "danger", busy = false, onConfirm, onCancel, confirmDisabled = false }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" aria-labelledby={`${id}-t`} onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}>
      <form method="dialog" onSubmit={(e) => { e.preventDefault(); onConfirm(); }}>
        <div className="dialog-body">
          <h2 id={`${id}-t`}>{title}</h2>
          {children}
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>{cancelLabel}</button>
          <button type="submit" className={`btn ${tone === "danger" ? "btn-danger" : "btn-primary"}`} disabled={busy || confirmDisabled} aria-busy={busy || undefined}>
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/** กลุ่มปุ่มเลือกค่าเดียว (เช่น ช่วงเวลา) */
export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
