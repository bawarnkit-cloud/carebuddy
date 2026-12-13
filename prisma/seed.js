// เพิ่มรายการบทเรียนภาษามือไทยที่วางแผนไว้ (ยังไม่ผ่านการตรวจสอบ จึงยังไม่แสดงวิดีโอบนเว็บ)
// รัน: npm run db:seed
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) });

const lessons = [
  { slug: "what-is-stress", title: "ความเครียดคืออะไร และสังเกตตัวเองอย่างไร", summary: "อาการของความเครียด และวิธีจัดการเบื้องต้น" },
  { slug: "breathing-446", title: "ฝึกหายใจคลายเครียด 4-4-6", summary: "ทำตามได้ทันที ใช้เวลา 2 นาที" },
  { slug: "depression-signs", title: "สัญญาณเตือนภาวะซึมเศร้า", summary: "เมื่อไรควรไปพบผู้เชี่ยวชาญ" },
  { slug: "where-to-get-help", title: "ขอความช่วยเหลือได้ที่ไหน", summary: "สายด่วน 1323, TTRS และการไปโรงพยาบาล" },
];

for (const [i, l] of lessons.entries()) {
  await prisma.signVideo.upsert({
    where: { slug: l.slug },
    update: {},
    create: {
      ...l,
      videoUrl: `/videos/${l.slug}.mp4`,
      captionsUrl: `/videos/${l.slug}.vtt`,
      transcript: "",
      verified: false,
      sortOrder: i,
    },
  });
}
console.log(`seeded ${lessons.length} planned sign-language lessons (verified = false)`);
await prisma.$disconnect();
