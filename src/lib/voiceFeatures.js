// Voice Analysis: วัดลักษณะเสียงด้วย JavaScript ล้วน (ทำงานในเบราว์เซอร์ ไม่ส่งเสียงออกไป)
// ความยาว ความดัง (dBFS) ระดับเสียง pitch (autocorrelation) สัดส่วนเวลาที่พูด จำนวนและความยาวช่วงหยุด
// ค่าเหล่านี้ใช้เพื่อการศึกษา ไม่ใช่ตัวชี้วัดสุขภาพจิต

const FRAME_MS = 30;

function median(a) {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function std(a) {
  const mu = a.reduce((s, v) => s + v, 0) / a.length;
  return Math.sqrt(a.reduce((s, v) => s + (v - mu) ** 2, 0) / a.length);
}
function percentile(a, p) {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

function pitchOf(frame, sr, fmin = 70, fmax = 400) {
  const n = frame.length;
  let mean = 0;
  for (const v of frame) mean += v;
  mean /= n;
  const x = Float32Array.from(frame, (v) => v - mean);
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  if (peak < 1e-4) return null;
  const lo = Math.floor(sr / fmax);
  const hi = Math.min(Math.floor(sr / fmin), n - 1);
  let r0 = 0;
  for (let i = 0; i < n; i++) r0 += x[i] * x[i];
  let best = -Infinity;
  let lag = lo;
  for (let k = lo; k < hi; k++) {
    let r = 0;
    for (let i = 0; i + k < n; i++) r += x[i] * x[i + k];
    if (r > best) { best = r; lag = k; }
  }
  return best > 0.3 * r0 ? sr / lag : null;
}

export function analyzeVoice(samples, sr) {
  const n = Math.max(1, Math.floor((sr * FRAME_MS) / 1000));
  const frames = [];
  for (let i = 0; i + n <= samples.length; i += n) frames.push(samples.subarray(i, i + n));
  if (!frames.length) frames.push(samples);
  const db = frames.map((f) => {
    let s = 0;
    for (const v of f) s += v * v;
    return 20 * Math.log10(Math.sqrt(s / f.length + 1e-12));
  });
  const thresh = Math.max(Math.max(...db) - 30, percentile(db, 20) + 6);
  const voiced = db.map((d) => d > thresh);

  const pauses = [];
  let run = 0;
  let started = false;
  for (const v of voiced) {
    if (v) {
      if (started && run * FRAME_MS >= 250) pauses.push((run * FRAME_MS) / 1000);
      started = true;
      run = 0;
    } else run += 1;
  }
  const pitches = [];
  frames.forEach((f, i) => {
    if (voiced[i]) {
      const p = pitchOf(f, sr);
      if (p) pitches.push(p);
    }
  });
  const voicedDb = db.filter((_, i) => voiced[i]);
  const r1 = (v) => Math.round(v * 10) / 10;
  return {
    durationS: r1(samples.length / sr),
    loudnessDb: r1(median(voicedDb.length ? voicedDb : db)),
    speechRatio: Math.round((voiced.filter(Boolean).length / voiced.length) * 100) / 100,
    pauses: pauses.length,
    meanPauseS: pauses.length ? Math.round((pauses.reduce((s, v) => s + v, 0) / pauses.length) * 100) / 100 : 0,
    pitchHz: pitches.length ? Math.round(median(pitches)) : null,
    pitchVarHz: pitches.length > 3 ? Math.round(std(pitches)) : null,
  };
}

/** ความเร็วพูด (ตัวอักษรต่อวินาที เฉพาะช่วงที่พูด) */
export function speakingRate(text, f) {
  const chars = String(text || "").replace(/\s+/g, "").length;
  const speaking = f.durationS * f.speechRatio;
  return chars && speaking > 0.3 ? Math.round((chars / speaking) * 10) / 10 : null;
}
