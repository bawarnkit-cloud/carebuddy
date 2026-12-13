import Link from "next/link";
import HelpPanel from "@/components/HelpPanel";
import { Icon } from "@/components/Icon";

export const metadata = { title: "ช่องทางขอความช่วยเหลือ" };

// หน้าคงที่: ใช้งานได้แม้ฐานข้อมูลหรือ AI ใช้งานไม่ได้
export default function Page() {
  return (
    <>
      <header className="page-header">
        <h1>ช่องทางขอความช่วยเหลือ</h1>
        <p>คุยกับคนจริงได้ ไม่ต้องรอให้เรื่องหนักก่อน ช่องทางที่ใช้ข้อความหรือวิดีโอได้อยู่ด้านบนสุด</p>
      </header>
      <div className="split">
        <HelpPanel headingLevel={2} />
        <div className="stack">
          <section className="panel panel-sunk" aria-labelledby="now-h">
            <h2 id="now-h">ถ้าอยู่ในอันตรายตอนนี้</h2>
            <p>โทร <a href="tel:1669"><strong>1669</strong></a> หรือให้คนใกล้ตัวช่วยโทร อยู่ในที่ปลอดภัย และอยู่ใกล้คนที่ไว้ใจ</p>
            <p className="hint">CareBuddy ไม่ได้ติดตามหรือแจ้งเจ้าหน้าที่แทนคุณ ต้องติดต่อด้วยตัวเองหรือให้คนใกล้ตัวช่วย</p>
          </section>
          <section className="panel" aria-labelledby="deaf-h">
            <h2 id="deaf-h">สำหรับผู้พิการทางการได้ยิน</h2>
            <p>เปิดการ์ดสื่อสารตัวอักษรใหญ่ แล้วหันหน้าจอให้คนตรงหน้าอ่าน เช่น ขอให้ช่วยโทร 1323 แทน</p>
            <Link href="/sign-language#cards" className="btn btn-secondary">
              <Icon name="card" /> เปิดการ์ดสื่อสาร
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
