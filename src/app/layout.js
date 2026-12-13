// ฟอนต์โหลดจากเครื่องตัวเอง (OFL-1.1) ไม่เรียก Google Fonts — ไม่ส่งข้อมูลผู้ใช้ไปบุคคลที่สาม
// Anuphan: หัวข้อ เมนู ปุ่ม ตัวเลข  ·  Sarabun (ฟอนต์เดิม มีหัว อ่านง่าย): เนื้อหา
import "@fontsource-variable/anuphan/wght.css";
import "@fontsource/sarabun/400.css";
import "@fontsource/sarabun/600.css";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import AppShell from "@/components/AppShell";

export const metadata = {
  title: { default: "เพื่อนรักนักดูแล (CareBuddy)", template: "%s | CareBuddy" },
  description: "พื้นที่ดูแลใจเบื้องต้น บันทึกอารมณ์ ทำแบบคัดกรอง ดูแนวโน้ม และหาช่องทางขอความช่วยเหลือ ใช้งานด้วยข้อความได้ทั้งหมด",
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#f8faf9" };

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
