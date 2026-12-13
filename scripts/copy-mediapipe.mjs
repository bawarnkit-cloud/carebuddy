// คัดลอกไฟล์ WebAssembly ของ MediaPipe ไปไว้ใน public/ เพื่อให้เว็บโหลดจากเซิร์ฟเวอร์ตัวเอง (ไม่พึ่ง CDN)
import { cpSync, existsSync, mkdirSync } from "node:fs";

const src = "node_modules/@mediapipe/tasks-vision/wasm";
const dest = "public/mediapipe/wasm";
if (existsSync(src)) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log("MediaPipe wasm copied to", dest);
}
