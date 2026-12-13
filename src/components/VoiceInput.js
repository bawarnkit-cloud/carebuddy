"use client";
// Voice Analysis + Speech-to-Text ในห้องแชท
// - ต้องยินยอม voice_data ก่อนเปิดไมโครโฟน
// - วิเคราะห์ลักษณะเสียงในเบราว์เซอร์ (ไม่ส่งไฟล์เสียงไปเซิร์ฟเวอร์)
// - แปลงเสียงเป็นข้อความด้วย Web Speech API (th-TH) ถ้าเบราว์เซอร์รองรับ
import { useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthProvider";
import { api } from "@/lib/client";
import { analyzeVoice, speakingRate } from "@/lib/voiceFeatures";
import { analyzeText } from "@/lib/emotion";
import { CONSENT_TYPES } from "@/lib/content";
import { Notice } from "./ui";
import { Icon } from "./Icon";

export default function VoiceInput({ onTranscript }) {
  const { user, consents, refresh } = useAuth();
  const [state, setState] = useState("idle"); // idle | consent | recording | processing
  const [error, setError] = useState(null);
  const [features, setFeatures] = useState(null);
  const rec = useRef(null);

  useEffect(() => () => rec.current?.stop?.(), []);

  const allowed = user && consents?.voice_data;

  const start = async () => {
    setError(null);
    if (!user) return setError("เข้าสู่ระบบและให้ความยินยอมก่อนใช้เสียง");
    if (!allowed) return setState("consent");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setError("เปิดไมโครโฟนไม่ได้ กรุณาอนุญาตการใช้ไมโครโฟนในเบราว์เซอร์");
    }
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const chunks = [];
    proc.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    src.connect(proc);
    proc.connect(ctx.destination);

    let transcript = "";
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recog = null;
    if (SR) {
      recog = new SR();
      recog.lang = "th-TH";
      recog.continuous = true;
      recog.interimResults = false;
      recog.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) transcript += e.results[i][0].transcript;
      };
      recog.onerror = () => {};
      try { recog.start(); } catch { recog = null; }
    }

    rec.current = {
      stop: async () => {
        setState("processing");
        recog?.stop();
        proc.disconnect();
        src.disconnect();
        stream.getTracks().forEach((t) => t.stop());
        const total = chunks.reduce((s, c) => s + c.length, 0);
        const all = new Float32Array(total);
        let o = 0;
        for (const c of chunks) { all.set(c, o); o += c.length; }
        const sr = ctx.sampleRate;
        await ctx.close();
        await new Promise((r) => setTimeout(r, 600)); // รอผลถอดเสียงสุดท้าย
        if (total < sr * 0.5) {
          setState("idle");
          return setError("เสียงสั้นเกินไป ลองพูดอย่างน้อย 2-3 วินาที");
        }
        const f = analyzeVoice(all, sr);
        const text = transcript.trim();
        const rate = speakingRate(text, f);
        const emo = text ? analyzeText(text) : null;
        const result = { ...f, speakingRate: rate, emotion: emo?.emotion ?? null, transcript: text, sttSupported: Boolean(SR) };
        setFeatures(result);
        try {
          await api("/api/voice", { method: "POST", body: { ...f, speakingRate: rate, emotion: emo?.emotion ?? null } });
        } catch (e) {
          setError("บันทึกค่าเสียงไม่สำเร็จ: " + e.message);
        }
        if (text) onTranscript(text);
        setState("idle");
      },
    };
    setState("recording");
  };

  const grant = async () => {
    try {
      await api("/api/consent", { method: "POST", body: { type: "voice_data", granted: true } });
      await refresh();
      setState("idle");
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      {state === "consent" && (
        <div className="panel panel-sky" style={{ marginBottom: 12 }}>
          <h3>ขอความยินยอมก่อน: {CONSENT_TYPES.voice_data.title}</h3>
          <p>{CONSENT_TYPES.voice_data.detail}</p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={grant}>ยินยอมและใช้เสียง</button>
            <button type="button" className="btn btn-secondary" onClick={() => setState("idle")}>ไม่ใช่ตอนนี้</button>
          </div>
        </div>
      )}
      <div className="row">
        {state === "recording" ? (
          <button type="button" className="btn btn-danger" onClick={() => rec.current?.stop()}>
            <Icon name="stop" /> หยุดฟัง
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={start} disabled={state === "processing"}>
            <Icon name="mic" /> {state === "processing" ? "กำลังวิเคราะห์เสียง…" : "พูดแทนการพิมพ์"}
          </button>
        )}
        <span className="hint" aria-live="polite">{state === "recording" ? "กำลังฟัง พูดได้เลย แล้วกดหยุดฟังเมื่อพูดจบ" : "ไม่บังคับ ทุกอย่างพิมพ์ได้"}</span>
      </div>
      {error && <div style={{ marginTop: 10 }}><Notice tone="warn" role="alert">{error}</Notice></div>}
      {features && (
        <details className="panel panel-sunk" style={{ marginTop: 12 }}>
          <summary><strong>ผลวิเคราะห์เสียงล่าสุด (ศึกษาเท่านั้น)</strong></summary>
          <div className="table-wrap">
            <table>
              <tbody>
                <tr><th scope="row">ความยาว</th><td>{features.durationS} วินาที</td></tr>
                <tr><th scope="row">ความดังเฉลี่ย</th><td>{features.loudnessDb} dBFS</td></tr>
                <tr><th scope="row">ระดับเสียง (pitch)</th><td>{features.pitchHz ? `${features.pitchHz} Hz` : "—"}</td></tr>
                <tr><th scope="row">ความแปรปรวน pitch</th><td>{features.pitchVarHz != null ? `${features.pitchVarHz} Hz` : "—"}</td></tr>
                <tr><th scope="row">สัดส่วนเวลาที่พูด</th><td>{Math.round(features.speechRatio * 100)}%</td></tr>
                <tr><th scope="row">ช่วงหยุด</th><td>{features.pauses} ครั้ง (เฉลี่ย {features.meanPauseS} วินาที)</td></tr>
                <tr><th scope="row">ความเร็วพูด</th><td>{features.speakingRate ? `${features.speakingRate} ตัวอักษร/วินาที` : "—"}</td></tr>
              </tbody>
            </table>
          </div>
          {!features.sttSupported && <p className="hint">เบราว์เซอร์นี้ไม่รองรับการแปลงเสียงเป็นข้อความ (ใช้ Chrome หรือ Edge)</p>}
          <p className="hint">ค่าเหล่านี้ใช้ศึกษาความสัมพันธ์กับอารมณ์ ไม่ใช่การประเมินสุขภาพจิต ไม่มีการเก็บไฟล์เสียง</p>
        </details>
      )}
    </div>
  );
}
