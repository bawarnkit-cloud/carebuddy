"use client";
// โหมดเรียลไทม์: เปิดกล้องแล้วทายท่ามือต่อเนื่อง และนำคำมาเรียงเป็นประโยค
// พอร์ตจาก real_time_app.py ทำงานในเบราว์เซอร์ทั้งหมด ไม่ส่งภาพไปเซิร์ฟเวอร์
//
// ขั้นตอนต่อ 1 เฟรม (ฟังก์ชัน step ด้านล่าง):
//   1. ครอปภาพกล้องเป็น 16:9 ขนาด 640x360  (Python: cv2.resize(frame, (640, 360)))
//   2. MediaPipe HandLandmarker โหมด VIDEO หาจุดบนมือ 21 จุด/มือ สูงสุด 2 มือ
//   3. ทำให้จุดนิ่งขึ้น (SMOOTH_ALPHA)                      -> createHandSmoother()
//   4. แปลงเป็นฟีเจอร์ 129 ค่า แล้วให้โมเดลทาย                -> rawFromLandmarks(), predict()
//   5. มั่นใจ ≥ 80% และทายคำเดิมติดกัน 8 เฟรม จึงเพิ่มลงประโยค -> createSentenceBuilder()
import { useEffect, useRef, useState } from "react";
import { predict, rawFromLandmarks } from "@/lib/signFeatures";
import { createHandSmoother, createSentenceBuilder, CONF_THRESHOLD, STABLE_FRAMES, MAX_WORDS } from "@/lib/signStream";
import { Loading, Notice } from "./ui";
import { Icon } from "./Icon";

const W = 640, H = 360; // ขนาดเดียวกับตอนบันทึกข้อมูลฝึก
// ประมวลผลประมาณ 15 เฟรมต่อวินาที: ประหยัดแบตมือถือ และทำให้ 8 เฟรม ≈ ครึ่งวินาที ใกล้เคียงกับโปรแกรม Python
const FRAME_MS = 66;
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
      // ตั้งค่าเหมือน real_time_app.py: VIDEO mode, 2 มือ, ความมั่นใจ 0.6
      const detector = await HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/models/hand_landmarker.task" },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });
      return { detector, model };
    })().catch((e) => { enginePromise = null; throw e; });
  }
  return enginePromise;
}

// ครอปกึ่งกลางให้เป็น 16:9 แล้วย่อเป็น 640x360 (ตรงกับที่กล่องกล้องแสดงผลแบบ object-fit: cover)
function drawCropped(ctx, source, sw, sh) {
  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (sw / sh > 16 / 9) { cw = Math.round(sh * 16 / 9); sx = Math.round((sw - cw) / 2); }
  else { ch = Math.round(sw * 9 / 16); sy = Math.round((sh - ch) / 2); }
  ctx.drawImage(source, sx, sy, cw, ch, 0, 0, W, H);
}

function drawHands(ctx, hands) {
  ctx.clearRect(0, 0, W, H);
  ctx.lineWidth = 3;
  for (const lms of hands) {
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
}

function statusText(v) {
  if (!v) return "กดปุ่ม \"เริ่มจดจำแบบเรียลไทม์\" เพื่อเปิดกล้อง";
  const pct = Math.round(v.p * 100);
  if (v.status === "no-hand") return "ไม่พบมือ ยกมือให้อยู่กลางภาพและเห็นนิ้วครบ";
  if (v.status === "unsure") return `ไม่แน่ใจ (${pct}%) ลองทำท่าให้ชัดขึ้น หรือท่านี้อาจไม่อยู่ในรายการ`;
  if (v.stable >= STABLE_FRAMES && v.words[v.words.length - 1] === v.label) return `มั่นใจ ${pct}% · อยู่ในประโยคแล้ว`;
  return `มั่นใจ ${pct}% · ค้างท่าไว้ ${v.stable}/${STABLE_FRAMES}`;
}

export default function LiveSignRecognizer() {
  const [engine, setEngine] = useState({ loading: true });
  const [camera, setCamera] = useState("off"); // off | starting | on | error
  const [view, setView] = useState(null);       // ผลล่าสุดจาก sentence builder
  const [words, setWords] = useState([]);
  const [announce, setAnnounce] = useState(""); // ข้อความสำหรับโปรแกรมอ่านหน้าจอ (เฉพาะตอนเพิ่มคำ)

  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const sentenceRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const engineRef = useRef(null);
  const procRef = useRef(null); // canvas ที่มองไม่เห็น ใช้ส่งภาพ 640x360 ให้ MediaPipe
  const smootherRef = useRef(createHandSmoother());
  const builderRef = useRef(createSentenceBuilder());
  const lastRef = useRef({ t: 0, ts: 0, key: "" });

  const stopLoop = () => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };

  const stopCamera = () => {
    stopLoop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    overlayRef.current?.getContext("2d").clearRect(0, 0, W, H);
    lastRef.current.key = "";
    setView(null);
    setCamera("off");
  };

  useEffect(() => {
    loadEngine()
      .then((e) => { engineRef.current = e; setEngine({ model: e.model }); })
      .catch(() => setEngine({ error: true }));
    return () => {
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // ประมวลผล 1 เฟรม
  const step = () => {
    rafRef.current = requestAnimationFrame(step);
    const v = videoRef.current;
    const eng = engineRef.current;
    if (!v || !eng || v.readyState < 2 || !v.videoWidth) return;

    const now = performance.now();
    const last = lastRef.current;
    if (now - last.t < FRAME_MS) return;
    last.t = now;

    const proc = procRef.current;
    drawCropped(proc.getContext("2d"), v, v.videoWidth, v.videoHeight);
    const ts = Math.max(Math.round(now), last.ts + 1); // VIDEO mode ต้องใช้เวลาที่เพิ่มขึ้นเสมอ
    last.ts = ts;

    let res;
    try { res = eng.detector.detectForVideo(proc, ts); } catch { return; }
    const handedness = res.handedness || res.handednesses || [];
    const hands = smootherRef.current.update(res.landmarks || [], handedness);
    const raw = rawFromLandmarks(hands, handedness);
    const top = raw ? predict(eng.model, raw)[0] : null;
    const snap = builderRef.current.push(top);

    const ov = overlayRef.current;
    if (ov) drawHands(ov.getContext("2d"), hands);

    // อัปเดตหน้าจอเฉพาะเมื่อมีอะไรเปลี่ยน
    const key = `${snap.status}|${snap.label}|${Math.round(snap.p * 100)}|${snap.stable}|${snap.words.join(" ")}`;
    if (key !== last.key) { last.key = key; setView(snap); }
    if (snap.added) {
      setWords(snap.words);
      setAnnounce(`เพิ่มคำ ${snap.added} ประโยคตอนนี้: ${snap.words.join(" ")}`);
    }
  };

  const startCamera = async () => {
    setCamera("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = s;
      videoRef.current.srcObject = s;
      await videoRef.current.play();
      if (!procRef.current) {
        procRef.current = document.createElement("canvas");
        procRef.current.width = W;
        procRef.current.height = H;
      }
      smootherRef.current.reset();
      lastRef.current = { t: 0, ts: 0, key: "" };
      setCamera("on");
      stopLoop();
      rafRef.current = requestAnimationFrame(step);
    } catch {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setCamera("error");
    }
  };

  const undo = () => { setWords(builderRef.current.undo()); setAnnounce("ลบคำสุดท้ายแล้ว"); };
  const clear = () => { setWords(builderRef.current.clear()); setAnnounce("ล้างประโยคแล้ว"); };
  const fullscreen = () => sentenceRef.current?.requestFullscreen?.().catch(() => {});

  if (engine.loading) return <Loading label="กำลังโหลดโมเดลจดจำท่ามือ..." />;
  if (engine.error) return <Notice tone="danger" role="alert"><p>โหลดโมเดลไม่สำเร็จ กรุณารีเฟรชหน้า</p></Notice>;

  const m = engine.model;
  const sentence = words.join(" ");
  const showLabel = view && view.status !== "no-hand";

  return (
    <div className="stack">
      <Notice tone="warn">
        <p><strong>ระบบทดลอง ไม่ใช่ล่ามแปลภาษามือ</strong> ระบบทายท่ามือทีละท่าจาก {m.labels.length} คำที่ฝึกไว้ แล้วนำคำมาเรียงต่อกันตามลำดับเท่านั้น
          ยังไม่เข้าใจท่าที่ต้องเคลื่อนไหวหรือไวยากรณ์ภาษามือ ภาพประมวลผลในเครื่องของคุณและไม่ถูกส่งหรือบันทึก</p>
      </Notice>
      <p><strong>คำที่ระบบรู้จัก ({m.labels.length} คำ):</strong></p>
      <div className="row" style={{ gap: 6 }}>{m.labels.map((l) => <span key={l} className="tag">{l}</span>)}</div>
      <p className="hint">ความแม่นยำโดยประมาณ {Math.round(m.heldout_take_accuracy * 100)}% เมื่อทดสอบกับรอบบันทึกที่โมเดลไม่เคยเห็น
        (ข้อมูลจากผู้ทำท่าเพียง 1 คน — คนอื่นอาจได้ผลต่ำกว่านี้)</p>

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="stack">
          <div className="camera-box" style={{ display: camera === "on" ? "block" : "none" }}>
            <video ref={videoRef} className="mirror" playsInline muted aria-label="ภาพจากกล้อง" />
            <canvas ref={overlayRef} className="mirror" width={W} height={H} aria-hidden="true" />
          </div>
          <div className="row">
            {camera !== "on" ? (
              <button type="button" className="btn btn-primary" onClick={startCamera} disabled={camera === "starting"} aria-busy={camera === "starting"}>
                <Icon name="camera" /> {camera === "starting" ? "กำลังเปิดกล้อง…" : "เริ่มจดจำแบบเรียลไทม์"}
              </button>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={stopCamera}>
                <Icon name="stop" /> หยุดและปิดกล้อง
              </button>
            )}
          </div>
          {camera === "error" && (
            <Notice tone="warn" role="alert"><p>เปิดกล้องไม่ได้ กรุณาอนุญาตการใช้กล้องในเบราว์เซอร์ หรือใช้โหมดภาพนิ่งแล้วเลือกรูปจากเครื่องแทน</p></Notice>
          )}
          <p className="hint">ทำท่าค้างไว้ประมาณครึ่งวินาที ระบบจะเพิ่มคำลงประโยคเมื่อมั่นใจอย่างน้อย {Math.round(CONF_THRESHOLD * 100)}%
            ติดกัน {STABLE_FRAMES} ครั้ง ถ้าจะใช้คำเดิมซ้ำ ให้ทำท่าอื่นคั่นก่อน</p>
        </div>

        <div className="stack">
          <div className="panel">
            <div className="stat-label">ท่าปัจจุบัน</div>
            <div className="stat-value" style={{ fontSize: "2.4rem" }}>
              {showLabel ? (view.status === "unsure" ? `${view.label}?` : view.label) : "—"}
            </div>
            <p className="hint" style={{ margin: 0 }}>{statusText(camera === "on" ? view : null)}</p>
            {camera === "on" && (
              <progress className="sign-progress" max={STABLE_FRAMES} value={view?.stable ?? 0}
                aria-label={`ความนิ่งของท่า ${view?.stable ?? 0} จาก ${STABLE_FRAMES}`} />
            )}
            <p className="fine" style={{ marginBottom: 0 }}>คะแนนจากโมเดลยังไม่ได้สอบเทียบ ไม่ใช่โอกาสที่ถูกต้องจริง</p>
          </div>

          <section className="stack" aria-labelledby="live-sentence-h">
            <h3 id="live-sentence-h" style={{ margin: 0 }}>ประโยค <span className="fine">(สูงสุด {MAX_WORDS} คำ)</span></h3>
            <div className="big-card sign-sentence" ref={sentenceRef}>
              {sentence || <span className="muted" style={{ fontSize: "var(--fs-md)", fontWeight: 400 }}>คำที่จดจำได้จะแสดงที่นี่</span>}
            </div>
            <div className="row">
              <button type="button" className="btn btn-secondary btn-sm" onClick={undo} disabled={!words.length}>ลบคำสุดท้าย</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={clear} disabled={!words.length}>
                <Icon name="trash" /> ล้างประโยค
              </button>
              <button type="button" className="btn btn-quiet btn-sm" onClick={fullscreen} disabled={!words.length}>แสดงเต็มจอ</button>
            </div>
          </section>
          <div className="sr-only" aria-live="polite" aria-atomic="true">{announce}</div>
        </div>
      </div>
    </div>
  );
}
