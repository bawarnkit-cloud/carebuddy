"use client";
// ทดลองจดจำท่ามือภาษามือไทยจากภาพนิ่ง (ทำงานในเบราว์เซอร์ทั้งหมด ไม่ส่งภาพไปเซิร์ฟเวอร์)
// MediaPipe HandLandmarker -> ฟีเจอร์ 129 ค่า -> canonicalize -> MLP
// โหมดเรียลไทม์อยู่ใน LiveSignRecognizer.js
import { useEffect, useRef, useState } from "react";
import { predict, rawFromLandmarks } from "@/lib/signFeatures";
import { Loading, Notice } from "./ui";
import { Icon } from "./Icon";

const W = 640, H = 360; // ภาพ 16:9 ขนาดเดียวกับตอนบันทึกข้อมูลฝึก
const MIN_CONF = 0.6;
const LINKS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];

let enginePromise = null;
function loadEngine() {
  if (!enginePromise) {
    enginePromise = (async () => {
      const [{ FilesetResolver, HandLandmarker }, model] = await Promise.all([
        import("@mediapipe/tasks-vision"),
        fetch("/models/sign_mlp.json").then((r) => { if (!r.ok) throw new Error("model"); return r.json(); }),
      ]);
      const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
      const detector = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/models/hand_landmarker.task" },
        runningMode: "IMAGE",
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
      });
      return { detector, model };
    })().catch((e) => { enginePromise = null; throw e; });
  }
  return enginePromise;
}

// ครอปกึ่งกลางให้เป็น 16:9 แล้วย่อเป็น 640x360
function drawCropped(ctx, source, sw, sh) {
  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (sw / sh > 16 / 9) { cw = Math.round(sh * 16 / 9); sx = Math.round((sw - cw) / 2); }
  else { ch = Math.round(sw * 9 / 16); sy = Math.round((sh - ch) / 2); }
  ctx.drawImage(source, sx, sy, cw, ch, 0, 0, W, H);
}

export default function SignRecognizer() {
  const [engine, setEngine] = useState({ loading: true });
  const [camera, setCamera] = useState("off"); // off | starting | on | error
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    loadEngine().then((e) => setEngine({ ...e })).catch(() => setEngine({ error: true }));
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const startCamera = async () => {
    setCamera("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = s;
      videoRef.current.srcObject = s;
      await videoRef.current.play();
      setCamera("on");
    } catch {
      setCamera("error");
    }
  };
  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamera("off");
  };

  const analyze = (source, sw, sh) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = W;
    canvas.height = H;
    drawCropped(ctx, source, sw, sh);
    const res = engine.detector.detect(canvas);
    const raw = rawFromLandmarks(res.landmarks || [], res.handedness || res.handednesses || []);
    // วาดจุดบนมือ
    ctx.lineWidth = 3;
    for (const lms of res.landmarks || []) {
      ctx.strokeStyle = "#ffffff";
      for (const [a, b] of LINKS) {
        ctx.beginPath();
        ctx.moveTo(lms[a].x * W, lms[a].y * H);
        ctx.lineTo(lms[b].x * W, lms[b].y * H);
        ctx.stroke();
      }
      ctx.fillStyle = "#127c80";
      for (const p of lms) { ctx.beginPath(); ctx.arc(p.x * W, p.y * H, 4, 0, 7); ctx.fill(); }
    }
    if (!raw) return setResult({ found: false });
    setResult({ found: true, top: predict(engine.model, raw).slice(0, 3) });
  };

  const capture = () => {
    const v = videoRef.current;
    setBusy(true);
    try { analyze(v, v.videoWidth, v.videoHeight); } finally { setBusy(false); }
    stopCamera();
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => { analyze(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(img.src); };
    img.onerror = () => setResult({ error: "เปิดไฟล์รูปนี้ไม่ได้" });
    img.src = URL.createObjectURL(f);
  };

  if (engine.loading) return <Loading label="กำลังโหลดโมเดลจดจำท่ามือ..." />;
  if (engine.error) return <Notice tone="danger" role="alert"><p>โหลดโมเดลไม่สำเร็จ กรุณารีเฟรชหน้า</p></Notice>;

  const m = engine.model;
  return (
    <div className="stack">
      <Notice tone="warn">
        <p><strong>ระบบทดลอง ไม่ใช่ล่ามแปลภาษามือ</strong> ถ่ายภาพนิ่ง 1 ภาพ แล้วระบบจะทายท่ามือจากรายการคำที่ฝึกไว้เท่านั้น
          ยังจดจำท่าที่ต้องเคลื่อนไหวหรือประโยคไม่ได้ ภาพประมวลผลในเครื่องของคุณและไม่ถูกส่งหรือบันทึก</p>
      </Notice>
      <p><strong>คำที่ระบบรู้จัก ({m.labels.length} คำ):</strong></p>
      <div className="row" style={{ gap: 6 }}>{m.labels.map((l) => <span key={l} className="tag">{l}</span>)}</div>
      <p className="hint">ความแม่นยำโดยประมาณ {Math.round(m.heldout_take_accuracy * 100)}% เมื่อทดสอบกับรอบบันทึกที่โมเดลไม่เคยเห็น
        (ข้อมูลจากผู้ทำท่าเพียง 1 คน — คนอื่นอาจได้ผลต่ำกว่านี้)</p>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="stack">
          <div className="camera-box" style={{ display: camera === "on" ? "block" : "none" }}>
            <video ref={videoRef} className="mirror" playsInline muted aria-label="ภาพจากกล้อง" />
          </div>
          <div className="row">
            {camera !== "on" ? (
              <button type="button" className="btn btn-primary" onClick={startCamera} disabled={camera === "starting"}>
                <Icon name="camera" /> {camera === "starting" ? "กำลังเปิดกล้อง…" : "เปิดกล้อง"}
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-primary" onClick={capture} disabled={busy}>ถ่ายภาพและทายท่ามือ</button>
                <button type="button" className="btn btn-secondary" onClick={stopCamera}>ปิดกล้อง</button>
              </>
            )}
            <label className="btn btn-secondary">
              <Icon name="image" /> เลือกรูปจากเครื่อง
              <input type="file" accept="image/*" onChange={onFile} className="sr-only" />
            </label>
          </div>
          {camera === "error" && <Notice tone="warn" role="alert"><p>เปิดกล้องไม่ได้ กรุณาอนุญาตการใช้กล้อง หรือเลือกรูปจากเครื่องแทน</p></Notice>}
          <p className="hint">ทำท่ามือให้เห็นทั้งมือ อยู่กลางภาพ และมีแสงสว่างพอ</p>
        </div>
        <div className="stack" aria-live="polite">
          <canvas ref={canvasRef} width={W} height={H} style={{ width: "100%", borderRadius: 16, background: "var(--sky-100)", display: result ? "block" : "none" }}
            role="img" aria-label="ภาพที่ถ่ายพร้อมจุดที่ตรวจจับบนมือ" />
          {result?.error && <Notice tone="danger" role="alert"><p>{result.error}</p></Notice>}
          {result && !result.error && !result.found && (
            <Notice tone="warn"><p>ไม่พบมือในภาพ ลองให้มืออยู่กลางภาพ แสงสว่างพอ และเห็นนิ้วครบ</p></Notice>
          )}
          {result?.found && (
            <div className="panel">
              <div className="stat-label">{result.top[0].p >= MIN_CONF ? "ระบบคิดว่าเป็น" : "ไม่แน่ใจ อาจเป็น"}</div>
              <div className="stat-value" style={{ fontSize: "2.4rem" }}>{result.top[0].label}</div>
              <div className="hint">คะแนนจากโมเดล {Math.round(result.top[0].p * 100)}% (ยังไม่ได้สอบเทียบ ไม่ใช่โอกาสที่ถูกต้อง)</div>
              {result.top[0].p < MIN_CONF && <p className="hint">ลองถ่ายใหม่ให้ชัดขึ้น หรือท่านี้อาจไม่อยู่ในรายการ</p>}
              <p style={{ marginTop: 10 }}><strong>ตัวเลือกอื่น</strong></p>
              <ul>{result.top.slice(1).map((t) => <li key={t.label}>{t.label} ({Math.round(t.p * 100)}%)</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
