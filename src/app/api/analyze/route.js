import { route, ok, fail, readJson } from "@/lib/api";
import { analyzeText } from "@/lib/emotion";
import { checkRisk } from "@/lib/safety";

// AI Text Analysis API: POST {text} -> sentiment + emotion (ไม่บันทึกข้อมูล)
export const POST = route(async ({ req }) => {
  const { text } = await readJson(req);
  if (typeof text !== "string" || !text.trim()) return fail("กรุณาส่งข้อความ");
  return ok({ ...analyzeText(text.slice(0, 5000)), risk: checkRisk(text) });
});
