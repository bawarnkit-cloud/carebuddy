import Link from "next/link";
import { HELP_CONTACTS, HELP_VERIFIED } from "@/lib/safety";
import { Icon } from "./Icon";

// ช่องทางขอความช่วยเหลือ (ช่องทางที่ใช้ข้อความ/วิดีโอได้อยู่ก่อน สำหรับผู้พิการทางการได้ยิน)
// เป็นข้อมูลคงที่ ใช้งานได้แม้ฐานข้อมูลหรือ AI ล่ม
export default function HelpPanel({ urgent = false, lead, headingLevel = 2, id = "help-heading", bare = false }) {
  const H = `h${headingLevel}`;
  const body = (
    <>
      {urgent && (
        <div className="notice notice-danger">
          <Icon name="help" />
          <div>
            {lead || <p><strong>ถ้าคุณกำลังคิดทำร้ายตัวเองหรืออยู่ในอันตราย โปรดติดต่อขอความช่วยเหลือตอนนี้</strong></p>}
            <p>อันตรายต่อชีวิตทันที โทร <a href="tel:1669">1669</a> หรือให้คนใกล้ตัวช่วยโทร</p>
          </div>
        </div>
      )}
      <H id={id}>ช่องทางขอความช่วยเหลือ</H>
      <ul className="help-list">
        {HELP_CONTACTS.map((c) => (
          <li key={c.name}>
            <div className="row" style={{ gap: "var(--s-2)" }}>
              <span className="help-name">{c.name}</span>
              {c.textOk && <span className="tag tag-mint">ใช้ข้อความหรือวิดีโอได้</span>}
            </div>
            <div className="hint">{c.how}</div>
            <div className="help-actions">
              {c.tel && (
                <a href={`tel:${c.tel}`}>
                  <Icon name="phone" size={18} /> โทร {c.tel}
                </a>
              )}
              {c.link && (
                <a href={c.link} target="_blank" rel="noopener noreferrer">
                  <Icon name="external" size={18} /> ดูช่องทางติดต่อ<span className="sr-only"> ของ {c.name} (เปิดในแท็บใหม่)</span>
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="fine" style={{ marginTop: "var(--s-3)" }}>
        ผู้พิการทางการได้ยิน: ใช้ <Link href="/sign-language#cards">การ์ดสื่อสาร</Link> เพื่อให้คนใกล้ตัวช่วยติดต่อแทนได้ •
        ข้อมูลช่องทางตรวจสอบล่าสุด {HELP_VERIFIED}
      </p>
    </>
  );
  if (bare) return body;
  return (
    <section className="panel" aria-labelledby={id} role={urgent ? "alert" : undefined}>
      {body}
    </section>
  );
}

/** การ์ดช่วยเหลือแบบย่อ (พื้นสีเข้มเพียงจุดเดียวของหน้า เพื่อให้หาเจอเร็ว) */
export function HelpCard({ headingLevel = 2 }) {
  const H = `h${headingLevel}`;
  return (
    <section className="panel panel-navy help-card" aria-labelledby="helpcard-h">
      <H id="helpcard-h"><Icon name="help" /> อยากคุยกับคนจริงตอนนี้</H>
      <a className="big-number" href="tel:1323">
        <Icon name="phone" size={28} /> 1323<span className="sr-only"> โทรสายด่วนสุขภาพจิต</span>
      </a>
      <p>สายด่วนสุขภาพจิต ฟรี เป็นความลับ ตลอด 24 ชั่วโมง แชทออนไลน์ได้ด้วย</p>
      <p>ผู้พิการทางการได้ยินใช้แอป TTRS ให้ล่ามภาษามือช่วยต่อสายได้ (ตรวจสอบเวลาให้บริการ)</p>
      <Link href="/help" className="btn btn-on-dark">ดูทุกช่องทาง</Link>
      <p className="fine">อันตรายต่อชีวิตทันที โทร 1669</p>
    </section>
  );
}
