"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import { BrandMark, Icon } from "./Icon";

export const NAV = [
  { href: "/", label: "หน้าหลัก", icon: "home" },
  { href: "/mood", label: "เช็กอินอารมณ์", icon: "mood" },
  { href: "/assessment", label: "แบบประเมินสุขภาพใจ", icon: "assessment" },
  { href: "/chat", label: "ห้องแชท AI", icon: "chat" },
  { href: "/summary", label: "สรุปสุขภาพใจ", icon: "summary" },
  { href: "/sign-language", label: "ภาษามือไทย", icon: "hand" },
];
const NAV_MORE = [
  { href: "/help", label: "ขอความช่วยเหลือ", icon: "help" },
  { href: "/settings", label: "ความเป็นส่วนตัว", icon: "shield" },
];

const SCALES = [
  { v: 1, label: "ก", sr: "ขนาดตัวอักษรปกติ" },
  { v: 1.15, label: "ก+", sr: "ตัวอักษรใหญ่" },
  { v: 1.3, label: "ก++", sr: "ตัวอักษรใหญ่มาก" },
];

function TextSizeControl() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    try {
      const s = Number(localStorage.getItem("cb-font-scale"));
      if (SCALES.some((x) => x.v === s)) setScale(s);
    } catch {
      /* storage unavailable */
    }
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--font-scale", String(scale));
    try {
      localStorage.setItem("cb-font-scale", String(scale));
    } catch {
      /* ignore */
    }
  }, [scale]);
  return (
    <div className="text-size" role="group" aria-label="ขนาดตัวอักษร">
      {SCALES.map((s, i) => (
        <button key={s.v} type="button" onClick={() => setScale(s.v)} aria-pressed={scale === s.v}
          style={{ fontSize: `${0.95 + i * 0.12}rem` }}>
          <span aria-hidden="true">{s.label}</span>
          <span className="sr-only">{s.sr}</span>
        </button>
      ))}
    </div>
  );
}

function NavLink({ item, pathname }) {
  const current = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
  return (
    <li>
      <Link href={item.href} aria-current={current ? "page" : undefined}>
        <Icon name={item.icon} />
        {item.label}
      </Link>
    </li>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const { user, loading, logout } = useAuth();
  const menuBtn = useRef(null);
  const closeBtn = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) requestAnimationFrame(() => menuBtn.current?.focus());
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const drawerOpen = mobile && open;

  return (
    <div className="shell">
      <a href="#main" className="skip-link">ข้ามไปที่เนื้อหาหลัก</a>
      {drawerOpen && <div className="backdrop" onClick={() => close(false)} aria-hidden="true" />}

      <div id="sidebar" className="sidebar" data-open={drawerOpen}
        role={drawerOpen ? "dialog" : undefined} aria-modal={drawerOpen || undefined} aria-label={drawerOpen ? "เมนูหลัก" : undefined}>
        <header className="sidebar-inner">
        <div className="sidebar-head">
          <Link href="/" className="brand">
            <BrandMark />
            <span className="brand-text">
              <span className="brand-name">เพื่อนรักนักดูแล</span>
              <span className="brand-sub">CareBuddy</span>
            </span>
          </Link>
          <button ref={closeBtn} type="button" className="icon-btn drawer-close" onClick={() => close()} aria-label="ปิดเมนู">
            <Icon name="close" />
          </button>
        </div>

        <nav aria-label="หน้าในระบบ">
          <ul className="nav">
            {NAV.map((n) => <NavLink key={n.href} item={n} pathname={pathname} />)}
          </ul>
          <p className="nav-group-label" id="nav-more">ช่วยเหลือและบัญชี</p>
          <ul className="nav" aria-labelledby="nav-more">
            {NAV_MORE.map((n) => <NavLink key={n.href} item={n} pathname={pathname} />)}
          </ul>
        </nav>

        <div className="sidebar-help">
          <div className="sidebar-help-title"><Icon name="help" /> ต้องการคุยกับคนจริงตอนนี้</div>
          <div className="help-line"><span>สายด่วนสุขภาพจิต</span><a href="tel:1323">1323</a></div>
          <div className="help-line"><span>เหตุฉุกเฉินทางการแพทย์</span><a href="tel:1669">1669</a></div>
          <Link href="/help" className="help-more">ช่องทางแบบข้อความและวิดีโอ</Link>
        </div>

        <div className="sidebar-account">
          <TextSizeControl />
          {loading ? null : user ? (
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="topbar-user"><Icon name="user" /> {user.displayName}</span>
              <button type="button" className="btn btn-quiet btn-sm" onClick={logout}>
                <Icon name="logout" size={18} /> ออกจากระบบ
              </button>
            </div>
          ) : (
            <div className="row">
              <Link className="btn btn-primary btn-sm" href="/login">เข้าสู่ระบบ</Link>
              <Link className="btn btn-secondary btn-sm" href="/register">สร้างบัญชี</Link>
            </div>
          )}
        </div>
        </header>
      </div>

      <div className="main-col" inert={drawerOpen || undefined}>
        <header className="topbar mobile-only-bar">
          <div className="topbar-left">
            <button ref={menuBtn} type="button" className="icon-btn mobile-only" aria-expanded={drawerOpen} aria-controls="sidebar"
              onClick={() => setOpen(true)} aria-label="เปิดเมนู">
              <Icon name="menu" />
            </button>
            <Link href="/" className="brand mobile-only">
              <BrandMark size={32} />
              <span className="brand-name"><span className="brand-word">CareBuddy</span><span className="sr-only"> หน้าหลัก</span></span>
            </Link>
          </div>
          <div className="topbar-right">
            <Link href="/help" className="btn btn-secondary btn-sm mobile-only">
              <Icon name="help" size={18} /> ช่วยเหลือ
            </Link>
          </div>
        </header>
        <main id="main" className="content" tabIndex={-1}>
          {children}
        </main>
        <footer className="footer">
          CareBuddy เป็นพื้นที่ดูแลใจเบื้องต้น ไม่ใช่เครื่องมือวินิจฉัยโรค ไม่ทดแทนผู้เชี่ยวชาญ และไม่ใช่บริการฉุกเฉิน
          หากอยู่ในอันตราย โทร 1669 หรือให้คนใกล้ตัวช่วยโทร
        </footer>
      </div>
    </div>
  );
}
