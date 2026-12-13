"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import HelpPanel, { HelpCard } from "@/components/HelpPanel";
import VoiceInput from "@/components/VoiceInput";
import { Icon } from "@/components/Icon";
import { ConfirmDialog, ErrorState, Notice, PageHeader, Skeleton } from "@/components/ui";
import { api } from "@/lib/client";

const WELCOME = { role: "assistant", content: "สวัสดี เราคือ CareBuddy ผู้ช่วย AI สำหรับดูแลใจเบื้องต้น วันนี้เป็นอย่างไรบ้าง อยากเล่าอะไรให้ฟังไหม" };
const STARTERS = ["วันนี้เครียดมาก", "รู้สึกเหงา", "นอนไม่หลับ", "อยากได้วิธีผ่อนคลาย", "วันนี้มีเรื่องดี ๆ"];
const MAX = 2000;

function AboutChat({ init }) {
  return (
    <section className="panel panel-sunk aside-block" aria-labelledby="about-h">
      <h2 id="about-h" style={{ fontSize: "var(--fs-md)" }}>เกี่ยวกับห้องแชทนี้</h2>
      <ul className="facts">
        <li><Icon name="info" size={18} /><span>คุณกำลังคุยกับ <strong>AI ไม่ใช่คน</strong> และไม่ใช่ผู้เชี่ยวชาญ ไม่วินิจฉัยโรคหรือแนะนำยา</span></li>
        <li>
          <Icon name="settings" size={18} />
          <span>
            {init.mode === "llm"
              ? "ตอบด้วยโมเดลภาษา (LLM) ข้อความของคุณจะถูกส่งไปประมวลผลที่ผู้ให้บริการ AI ภายนอก"
              : "ตอนนี้ตอบด้วยโหมดตอบตามกฎ (ยังไม่ได้ตั้งค่า LLM) ข้อความไม่ถูกส่งไปบริการภายนอก"}
          </span>
        </li>
        <li><Icon name="lock" size={18} /><span>{init.saving ? "บันทึกประวัติแชทแบบเข้ารหัส ตามที่คุณยินยอม" : "ไม่บันทึกบทสนทนา ปิดหน้าแล้วหายไป"}</span></li>
        <li><Icon name="alert" size={18} /><span>ถ้าข้อความมีสัญญาณอันตราย ระบบจะแสดงช่องทางขอความช่วยเหลือ แต่จะไม่แจ้งใครแทนคุณ</span></li>
      </ul>
    </section>
  );
}

export default function ChatView() {
  const { user, loading: authLoading } = useAuth();
  const [init, setInit] = useState({ loading: true });
  const [messages, setMessages] = useState([WELCOME]);
  const [pending, setPending] = useState(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const logRef = useRef(null);
  const inputRef = useRef(null);

  const load = () => {
    setInit({ loading: true });
    api("/api/chat")
      .then((d) => {
        setInit({ mode: d.mode, saving: d.saving });
        setMessages(d.messages.length ? d.messages : [WELCOME]);
      })
      .catch((e) => setInit({ error: e }));
  };
  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, user?.id]);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages, pending]);

  const send = async (content) => {
    const msg = content.trim();
    if (!msg || sending) return;
    setPending(msg);
    setText("");
    setSending(true);
    setError(null);
    const next = [...messages, { role: "user", content: msg }];
    try {
      const r = await api("/api/chat", { method: "POST", body: { messages: next.map(({ role, content }) => ({ role, content })) } });
      // แสดงข้อความของผู้ใช้เป็น "ส่งแล้ว" หลังเซิร์ฟเวอร์รับเท่านั้น
      setMessages([
        ...messages,
        { role: "user", content: msg, emotionLabel: r.analysis.emotion !== "neutral" ? r.analysis.emotionLabel : null },
        { role: "assistant", content: r.reply, risk: r.risk },
      ]);
    } catch (e) {
      setError(e.message);
      setText((t) => t || msg); // คืนข้อความที่พิมพ์ไว้ ไม่ให้หาย
    } finally {
      setPending(null);
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const clearHistory = async () => {
    if (init.saving) {
      setClearing(true);
      try {
        await api("/api/chat", { method: "DELETE" });
      } catch (e) {
        setClearing(false);
        setConfirmClear(false);
        return setError(e.message);
      }
      setClearing(false);
    }
    setConfirmClear(false);
    setMessages([WELCOME]);
    inputRef.current?.focus();
  };

  if (init.loading) {
    return (
      <>
        <PageHeader title="ห้องแชท AI">พิมพ์เล่าอะไรก็ได้ ใช้ภาษาแบบไหนก็ได้ รวมถึงการเรียงคำแบบภาษามือ</PageHeader>
        <div className="panel"><Skeleton lines={4} label="กำลังเปิดห้องแชท…" /></div>
      </>
    );
  }
  if (init.error) {
    return (
      <>
        <PageHeader title="ห้องแชท AI" />
        <div className="split">
          <div className="panel"><ErrorState title="เปิดห้องแชทไม่สำเร็จ" error={init.error} onRetry={load} /></div>
          <HelpPanel />
        </div>
      </>
    );
  }

  const lastRisk = [...messages].reverse().find((m) => m.role === "assistant")?.risk;
  const fresh = messages.length <= 1;

  return (
    <>
      <PageHeader title="ห้องแชท AI">พิมพ์เล่าอะไรก็ได้ ใช้ภาษาแบบไหนก็ได้ รวมถึงการเรียงคำแบบภาษามือ</PageHeader>

      {lastRisk === "high" && <HelpPanel urgent id="help-urgent" />}

      <div className="chat-layout">
        <div className="stack">
          <section className="chat-panel" aria-labelledby="chat-h">
            <div className="chat-head">
              <div className="chat-who">
                <span className="chat-avatar" aria-hidden="true"><Icon name="chat" /></span>
                <div>
                  <h2 id="chat-h" style={{ margin: 0, fontSize: "var(--fs-base)" }}>CareBuddy <span className="tag">AI</span></h2>
                  <span>{init.mode === "llm" ? "โมเดลภาษา (LLM)" : "โหมดตอบตามกฎ"} • {init.saving ? "บันทึกประวัติ" : "ไม่บันทึกประวัติ"}</span>
                </div>
              </div>
              {!fresh && (
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => setConfirmClear(true)}>
                  {init.saving ? <><Icon name="trash" size={18} /> ลบประวัติแชท</> : <><Icon name="refresh" size={18} /> เริ่มใหม่</>}
                </button>
              )}
            </div>
            <div className="chat-log" ref={logRef} role="log" aria-live="polite" aria-relevant="additions" tabIndex={0} aria-label="ข้อความในบทสนทนา">
              {messages.map((m, i) => (
                <div key={m.id ?? i} className={`msg msg-${m.role}`}>
                  <span className="sr-only">{m.role === "user" ? "คุณ: " : "CareBuddy AI: "}</span>
                  {m.content}
                  {m.emotionLabel && <span className="msg-meta">อารมณ์ที่ระบบอ่านได้: {m.emotionLabel}</span>}
                </div>
              ))}
              {pending && (
                <div className="msg msg-user is-pending">
                  <span className="sr-only">คุณ: </span>{pending}
                  <span className="msg-meta">กำลังส่ง…</span>
                </div>
              )}
              {sending && (
                <div className="msg msg-assistant" role="status">
                  <span className="typing" aria-hidden="true"><i /><i /><i /></span>
                  <span className="sr-only">CareBuddy กำลังตอบ</span>
                </div>
              )}
            </div>
            <form className="composer" onSubmit={(e) => { e.preventDefault(); send(text); }}>
              <div>
                <label htmlFor="chat-input" className="sr-only">ข้อความของคุณ</label>
                <textarea id="chat-input" ref={inputRef} value={text} maxLength={MAX} rows={1}
                  placeholder="พิมพ์ความรู้สึกของคุณ…" onChange={(e) => setText(e.target.value)}
                  aria-describedby="chat-keys"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); }
                  }} />
                <span id="chat-keys" className="sr-only">กด Enter เพื่อส่ง Shift+Enter เพื่อขึ้นบรรทัดใหม่</span>
              </div>
              <button className="btn btn-primary" disabled={sending || !text.trim()} aria-busy={sending || undefined}>
                <Icon name="send" size={18} /> ส่ง
              </button>
            </form>
          </section>

          <div aria-live="assertive">
            {error && <Notice tone="danger"><p>ส่งไม่สำเร็จ: {error}</p><p>ข้อความของคุณยังอยู่ในช่องพิมพ์ ลองส่งอีกครั้งได้</p></Notice>}
          </div>

          {fresh && (
            <div>
              <p className="label" id="starters-l" style={{ marginBottom: "var(--s-2)" }}>ไม่รู้จะเริ่มยังไง ลองแตะประโยคนี้</p>
              <div className="starters" role="group" aria-labelledby="starters-l">
                {STARTERS.map((q) => <button key={q} type="button" className="starter" disabled={sending} onClick={() => send(q)}>{q}</button>)}
              </div>
            </div>
          )}
          <VoiceInput onTranscript={(t) => setText((x) => (x ? x + " " : "") + t)} />
          {!user && <p className="fine">ห้องแชทใช้ได้โดยไม่ต้องเข้าสู่ระบบ บทสนทนาจะไม่ถูกบันทึก <Link href="/login?next=/chat">เข้าสู่ระบบ</Link></p>}
        </div>

        <div className="chat-aside">
          <AboutChat init={init} />
          <div className="aside-block"><HelpCard /></div>
        </div>
      </div>

      <ConfirmDialog open={confirmClear} busy={clearing}
        title={init.saving ? "ลบประวัติแชททั้งหมด?" : "เริ่มบทสนทนาใหม่?"}
        confirmLabel={init.saving ? "ลบประวัติแชท" : "เริ่มใหม่"} tone={init.saving ? "danger" : "primary"}
        onCancel={() => setConfirmClear(false)} onConfirm={clearHistory}>
        <p>{init.saving ? "ข้อความแชททั้งหมดที่บันทึกไว้ในบัญชีจะถูกลบจากฐานข้อมูล และย้อนกลับไม่ได้" : "ข้อความบนหน้าจอจะหายไป (ระบบไม่ได้บันทึกบทสนทนานี้ไว้)"}</p>
      </ConfirmDialog>
    </>
  );
}
