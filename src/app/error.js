"use client";
import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function Error({ reset }) {
  return (
    <div className="panel state" role="alert" style={{ maxWidth: "40rem", margin: "var(--s-6) auto" }}>
      <Icon name="alert" size={28} className="state-icon" />
      <h1 style={{ fontSize: "var(--fs-lg)" }}>หน้านี้แสดงผลไม่สำเร็จ</h1>
      <p>ลองโหลดอีกครั้ง ถ้ายังไม่ได้ กลับไปหน้าหลักแล้วเริ่มใหม่ ช่องทางขอความช่วยเหลือยังใช้ได้เสมอ</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={reset}><Icon name="refresh" /> โหลดอีกครั้ง</button>
        <Link href="/help" className="btn btn-secondary">ช่องทางขอความช่วยเหลือ</Link>
      </div>
    </div>
  );
}
