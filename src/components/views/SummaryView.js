"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { HelpCard } from "@/components/HelpPanel";
import ActivityCard from "@/components/ActivityCard";
import { BarList, LineChart } from "@/components/Charts";
import { Icon, MoodFace } from "@/components/Icon";
import { EmptyState, ErrorState, Loading, LoginPrompt, PageHeader, Segmented, Skeleton } from "@/components/ui";
import { api, formatDate } from "@/lib/client";
import { EMOTIONS } from "@/lib/emotion";
import { MOOD_BY_KEY, VALENCE_TICKS } from "@/lib/content";
import { SEVERITY_LABEL } from "@/lib/phq9";

// ถ้อยคำบรรยายแนวโน้ม: บอกสิ่งที่เห็นในบันทึก ไม่ตัดสินและไม่สรุปเชิงคลินิก
const TREND = {
  up: "ช่วงหลังของช่วงเวลานี้ อารมณ์ที่คุณบันทึกเอนไปทางสบายใจมากกว่าช่วงแรก",
  down: "ช่วงหลังของช่วงเวลานี้ คุณบันทึกอารมณ์ที่หนักใจบ่อยกว่าช่วงแรก ถ้ารู้สึกแบบนี้ต่อเนื่องเกิน 2 สัปดาห์ ลองคุยกับคนที่ไว้ใจ ทำแบบประเมิน หรือปรึกษาผู้เชี่ยวชาญ",
  stable: "อารมณ์ที่คุณบันทึกในช่วงแรกและช่วงหลังของช่วงเวลานี้ใกล้เคียงกัน",
};
const MIN_TREND_DAYS = 3;
const VOICE_LABEL = { pitchHz: "ระดับเสียง", pitchVarHz: "ความแปรปรวนระดับเสียง", loudnessDb: "ความดัง", speakingRate: "ความเร็วพูด", meanPauseS: "ความยาวช่วงหยุด" };
const shortDay = (d) => formatDate(d + "T12:00:00+07:00", false);
const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);

function Report({ days }) {
  const [s, setS] = useState({ loading: true });
  const load = useCallback(() => {
    setS({ loading: true });
    api(`/api/summary?days=${days}`).then((d) => setS({ data: d })).catch((e) => setS({ error: e }));
  }, [days]);
  useEffect(() => {
    load();
    window.addEventListener("cb-data-changed", load);
    return () => window.removeEventListener("cb-data-changed", load);
  }, [load]);

  if (s.loading) return <div className="panel"><Skeleton lines={6} label="กำลังสรุปข้อมูล…" /></div>;
  if (s.error) return <div className="panel"><ErrorState error={s.error} onRetry={load} /></div>;
  const d = s.data;
  const daysWithData = d.daily.length;
  const top = d.topMood ? MOOD_BY_KEY[d.topMood] : null;

  return (
    <div className="stack-lg">
      {/* บันทึกอารมณ์ */}
      <section aria-labelledby="mood-h">
        <div className="section-head">
          <h2 id="mood-h">บันทึกอารมณ์</h2>
          <Link href="/mood" className="btn btn-secondary btn-sm"><Icon name="mood" size={18} /> เช็กอินวันนี้</Link>
        </div>
        {d.checkins === 0 ? (
          <div className="panel">
            <EmptyState title={`ยังไม่มีการเช็กอินใน ${days} วันที่ผ่านมา`}
              action={<Link href="/mood" className="btn btn-primary">เช็กอินอารมณ์</Link>}>
              เมื่อบันทึกได้อย่างน้อย {MIN_TREND_DAYS} วัน ส่วนนี้จะแสดงแนวโน้มให้
            </EmptyState>
          </div>
        ) : (
          <div className="stack">
            <div className="panel">
              <dl className="stats">
                <div className="stat"><dt>เช็กอิน</dt><dd className="stat-value">{d.checkins}<small>ครั้ง ใน {daysWithData} วัน</small></dd></div>
                <div className="stat">
                  <dt>อารมณ์ที่บันทึกบ่อยที่สุด</dt>
                  <dd className="stat-value" style={{ display: "flex", alignItems: "center", gap: "var(--s-2)" }}>
                    {top && <MoodFace mood={d.topMood} size={32} />}{top ? top.label : "—"}
                  </dd>
                </div>
                <div className="stat">
                  <dt>ระดับอารมณ์เฉลี่ย</dt>
                  <dd className="stat-value">{d.avgValence == null ? "—" : signed(d.avgValence)}<small>จาก −2 หนักใจ ถึง +2 สบายใจ</small></dd>
                </div>
              </dl>
              <hr />
              {daysWithData >= MIN_TREND_DAYS && TREND[d.trend] ? (
                <p style={{ maxWidth: "var(--reading-max)" }}>{TREND[d.trend]}</p>
              ) : (
                <p className="muted">ข้อมูลยังไม่พอบอกแนวโน้ม: มีบันทึก {daysWithData} วัน ต้องมีอย่างน้อย {MIN_TREND_DAYS} วัน</p>
              )}
              <p className="fine">เป็นการเทียบค่าเฉลี่ยจากสิ่งที่คุณบันทึกเอง ไม่ใช่การประเมินสุขภาพจิต</p>
            </div>

            <div className="split">
              <section className="panel" aria-labelledby="trend-h">
                <h3 id="trend-h">ระดับอารมณ์เฉลี่ยรายวัน</h3>
                {daysWithData >= 2 ? (
                  <LineChart points={d.daily.map((p) => ({ x: p.day, y: p.value }))} min={-2} max={2} formatX={shortDay}
                    label={`กราฟระดับอารมณ์เฉลี่ยรายวัน ${days} วันล่าสุด จากหนักใจ (−2) ถึงสบายใจ (+2)`} yLabels={VALENCE_TICKS}
                    valueLabel="ระดับเฉลี่ย (−2 หนักใจ ถึง +2 สบายใจ)" formatY={signed} />
                ) : (
                  <p className="muted">มีบันทึกวันเดียว ({shortDay(d.daily[0].day)} ระดับเฉลี่ย {signed(d.daily[0].value)}) — กราฟจะแสดงเมื่อมีอย่างน้อย 2 วัน</p>
                )}
              </section>
              <section className="panel" aria-labelledby="count-h">
                <h3 id="count-h">อารมณ์ที่เลือก</h3>
                <BarList label="จำนวนครั้งของแต่ละอารมณ์ที่เลือก"
                  items={Object.entries(d.moodCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: k, icon: <MoodFace mood={k} size={24} />, label: MOOD_BY_KEY[k].label, value: v }))} />
                {Object.keys(d.emotionCounts).length > 0 && (
                  <>
                    <h3 style={{ marginTop: "var(--s-5)" }}>อารมณ์จากคำในบันทึก</h3>
                    <BarList label="อารมณ์ที่ระบบวิเคราะห์คำพบในข้อความบันทึก"
                      items={Object.entries(d.emotionCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ key: k, label: EMOTIONS[k], value: v }))} />
                    <p className="fine">จากระบบวิเคราะห์คำแบบพจนานุกรม (ทดลอง) อาจคลาดเคลื่อน</p>
                  </>
                )}
              </section>
            </div>
          </div>
        )}
      </section>

      {/* แบบประเมิน — แยกจากบันทึกอารมณ์ */}
      <section aria-labelledby="phq-h">
        <div className="section-head">
          <h2 id="phq-h">ผลแบบประเมิน PHQ-9</h2>
          <span className="hint">แสดงทุกครั้งที่บันทึกไว้ ไม่จำกัดช่วงเวลา</span>
        </div>
        <div className="panel">
          {d.assessments.length === 0 ? (
            <EmptyState title="ยังไม่มีผลแบบประเมินที่บันทึกไว้" action={<Link href="/assessment" className="btn btn-secondary">ทำแบบประเมิน</Link>}>
              ทำได้เมื่อพร้อม ผลเป็นการคัดกรองเบื้องต้น ไม่ใช่การวินิจฉัย
            </EmptyState>
          ) : (
            <div className="stack">
              {d.assessments.length > 1 && (
                <LineChart points={d.assessments.map((a) => ({ x: a.createdAt, y: a.score }))} min={0} max={27} formatX={(x) => formatDate(x, false)}
                  label="กราฟคะแนน PHQ-9 ตามเวลา (0 ถึง 27)" valueLabel="คะแนน (0–27)" height={190}
                  yLabels={[{ v: 0, t: "0" }, { v: 9, t: "9" }, { v: 18, t: "18" }, { v: 27, t: "27" }]} />
              )}
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">ประวัติผลแบบประเมิน PHQ-9</caption>
                  <thead><tr><th scope="col">วันที่</th><th scope="col">คะแนน (จาก 27)</th><th scope="col">ผลคัดกรอง</th></tr></thead>
                  <tbody>
                    {[...d.assessments].reverse().map((a) => (
                      <tr key={a.id}><td>{formatDate(a.createdAt)}</td><td className="num">{a.score}</td><td>{SEVERITY_LABEL[a.severity]}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="fine">ผลคัดกรองไม่ใช่การวินิจฉัย ถ้ามีข้อกังวล ควรคุยกับผู้เชี่ยวชาญ</p>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="act-h">
        <h2 id="act-h">ลองทำดูไหม</h2>
        <div className="grid grid-2">{d.activities.map((a) => <ActivityCard key={a.id} activity={a} />)}</div>
      </section>

      <section aria-labelledby="voice-h">
        <details className="panel panel-sunk">
          <summary><h2 id="voice-h" style={{ display: "inline", fontSize: "var(--fs-md)" }}>การศึกษาเรื่องเสียงกับอารมณ์ (ทดลอง)</h2></summary>
          <div style={{ marginTop: "var(--s-3)" }}>
            <p className="hint">เปรียบเทียบค่าที่วัดจากเสียง (เมื่อคุณใช้ปุ่มพูดในห้องแชท) กับระดับอารมณ์ที่เช็กอินในวันเดียวกัน เพื่อการศึกษาเท่านั้น ไม่ใช่การประเมินสุขภาพจิต</p>
            {d.voice.samples === 0 ? (
              <p className="muted">ยังไม่มีข้อมูลเสียง ส่วนนี้ไม่จำเป็นต่อการใช้งาน</p>
            ) : (
              <>
                <p>ข้อมูลเสียง {d.voice.samples} ครั้ง จับคู่กับการเช็กอินวันเดียวกันได้ {d.voice.pairedWithMood} ครั้ง</p>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th scope="col">ค่าที่วัด</th><th scope="col">จำนวนคู่</th><th scope="col">สหสัมพันธ์กับอารมณ์ (r)</th></tr></thead>
                    <tbody>
                      {Object.entries(d.voice.correlation).map(([k, c]) => (
                        <tr key={k}><td>{VOICE_LABEL[k]}</td><td>{c.n}</td><td>{c.r == null ? "ข้อมูลยังไม่พอ (ต้องมีอย่างน้อย 5 คู่)" : c.r}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="fine">r ใกล้ +1 หรือ −1 แปลว่าสัมพันธ์กันมาก ใกล้ 0 แปลว่าแทบไม่สัมพันธ์ ข้อมูลจำนวนน้อยอาจให้ผลคลาดเคลื่อน และความสัมพันธ์ไม่ได้บอกเหตุและผล</p>
              </>
            )}
          </div>
        </details>
      </section>
    </div>
  );
}

const PERIODS = [7, 30, 90].map((v) => ({ value: v, label: `${v} วัน` }));

export default function SummaryView() {
  const { user, loading } = useAuth();
  const [days, setDays] = useState(30);
  const [since, setSince] = useState(null);
  useEffect(() => setSince(new Date(Date.now() - days * 864e5)), [days]);
  return (
    <>
      <PageHeader title="สรุปสุขภาพใจ"
        actions={user && <Segmented label="ช่วงเวลาของบันทึกอารมณ์" options={PERIODS} value={days} onChange={setDays} />}>
        {user && since ? `บันทึกอารมณ์ตั้งแต่ ${formatDate(since, false)} ถึงวันนี้ และผลแบบประเมินทั้งหมดของคุณ` : "ประวัติอารมณ์และผลแบบประเมินของคุณ แยกให้ดูทีละส่วน"}
      </PageHeader>
      {loading ? <Loading /> : !user ? (
        <div className="panel"><LoginPrompt what="ดูสรุปสุขภาพใจของคุณ" /></div>
      ) : (
        <div className="stack-lg">
          <Report days={days} />
          <div className="split">
            <section className="panel panel-sunk" aria-labelledby="privacy-h">
              <h2 id="privacy-h" style={{ fontSize: "var(--fs-md)" }}>ข้อมูลของคุณ</h2>
              <p className="muted">ทุกอย่างในหน้านี้มาจากสิ่งที่คุณบันทึกเอง ดาวน์โหลด ถอนความยินยอม หรือลบได้ทุกเมื่อ</p>
              <Link href="/settings" className="btn btn-secondary"><Icon name="shield" /> ความเป็นส่วนตัวและข้อมูล</Link>
            </section>
            <HelpCard />
          </div>
        </div>
      )}
    </>
  );
}
