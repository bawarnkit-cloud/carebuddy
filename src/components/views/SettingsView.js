"use client";
import { useAuth } from "@/components/AuthProvider";
import MyDataPanel from "@/components/MyDataPanel";
import { Loading, LoginPrompt, PageHeader } from "@/components/ui";

const PRIVACY_POINTS = [
  "เก็บเฉพาะข้อมูลที่คุณยินยอม และใช้เพื่อแสดงประวัติและแนวโน้มให้คุณดูเท่านั้น",
  "ข้อความบันทึกอารมณ์และแชทถูกเข้ารหัส (AES-256-GCM) ก่อนบันทึก รหัสผ่านเก็บเป็นค่าแฮช (bcrypt)",
  "ข้อมูลเข้าถึงได้เฉพาะบัญชีของคุณ ไม่ขายหรือเปิดเผยให้ผู้อื่น",
  "เมื่อผู้ดูแลระบบเปิดใช้ AI แชทบอท ข้อความแชทจะถูกส่งไปประมวลผลที่ผู้ให้บริการ AI ภายนอก (ห้องแชทจะบอกโหมดที่ใช้อยู่เสมอ)",
  "การแปลงเสียงเป็นข้อความใช้บริการของเบราว์เซอร์ ซึ่งอาจส่งเสียงไปประมวลผลที่ผู้ให้บริการเบราว์เซอร์ ระบบไม่เก็บไฟล์เสียง",
];

export default function SettingsView() {
  const { user, loading } = useAuth();
  return (
    <>
      <PageHeader title="ความเป็นส่วนตัวและข้อมูล">
        จัดการความยินยอม ดาวน์โหลด หรือลบข้อมูลของคุณ
      </PageHeader>
      {loading ? <Loading /> : !user ? (
        <div className="panel"><LoginPrompt what="จัดการข้อมูลของคุณ" next="/settings" /></div>
      ) : (
        <div className="split">
          <div className="panel"><MyDataPanel /></div>
          <aside className="panel panel-sunk" aria-labelledby="privacy-h">
            <h2 id="privacy-h">เราดูแลข้อมูลอย่างไร</h2>
            <ul className="facts">
              {PRIVACY_POINTS.map((p) => (
                <li key={p}><span aria-hidden="true">•</span><span>{p}</span></li>
              ))}
            </ul>
            <p className="fine" style={{ marginTop: "var(--s-4)" }}>บัญชี: {user.email}</p>
          </aside>
        </div>
      )}
    </>
  );
}
