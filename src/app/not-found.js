import Link from "next/link";
import { StillWater } from "@/components/Icon";

export default function NotFound() {
  return (
    <div className="panel state" style={{ maxWidth: "40rem", margin: "var(--s-6) auto" }}>
      <StillWater />
      <h1 style={{ fontSize: "var(--fs-lg)" }}>ไม่พบหน้านี้</h1>
      <p>ลิงก์อาจพิมพ์ผิด หรือหน้านี้ถูกย้ายไปแล้ว</p>
      <div className="row">
        <Link href="/" className="btn btn-primary">กลับหน้าหลัก</Link>
        <Link href="/help" className="btn btn-secondary">ช่องทางขอความช่วยเหลือ</Link>
      </div>
    </div>
  );
}
