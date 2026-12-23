// برگهٔ ضبط صدا برای دو نقش (T توسعه‌دهنده، C Claude) از فیلم‌نامه. اجرا: node scripts/build-recording-sheet.mjs → docs/VOICE_RECORDING_FA.md
import fs from 'node:fs'; import { CUES } from '../src/timeline/script.draft.mjs';
const roles = { T: 'توسعه‌دهنده (آدم)', C: 'Claude' };
let md = `# راهنمای ضبط صدا (دو نقش)\n\n**چه چیزی لازم است:** همهٔ جمله‌های هر نقش، کامل. «یک نمونهٔ تُن» کافی نیست؛ صدای فارسی طبیعیِ رایگان با کلون‌کردن از روی نمونه در این محیط وجود ندارد.\n\n- دو نفر: هر کس یک نقش. یک نفر: هر دو نقش را بخوانید؛ صدای Claude را من با فیلتر پایین‌تر/متمایز می‌کنم (\`voices.json → C.recordedFx\`).\n- جای ساکت، موبایل حدود ۱۵ سانت از دهان، پشت یک بالش/پتو برای کم‌کردن اکو. فایل: m4a یا wav.\n- **هر نقش یک ضبط پیوسته:** جمله، ۲ ثانیه سکوت کامل، جملهٔ بعد، به همین ترتیب. وسط یک جمله مکث بیش از حدود ۰٫۸ ثانیه نکنید (وگرنه دو جمله شمرده می‌شود). اگر جمله‌ای اشتباه شد: ۲ ثانیه مکث و همان جمله را کامل دوباره بگویید (خودتان یادداشت کنید کدام شماره؛ من اولی را حذف می‌کنم).\n- لحن را از ستون «حالت» بگیرید؛ محاوره‌ای و همان‌طور که نوشته شده (\`می‌خوام\`، \`می‌گه\`).\n- بعد از ضبط: \`node scripts/ingest-voice.mjs T ضبط-T.m4a\` (و C). اسکریپت تعداد جمله‌ها را می‌شمارد؛ اگر نخورد، فهرست زمان‌ها را نشان می‌دهد.\n- راه دیگر: هر جمله یک فایل با نام شناسه (مثلاً \`a01.m4a\`) در یک پوشه؛ \`node scripts/ingest-voice.mjs --dir پوشه\`.\n- فایل‌های ضبط‌شده در \`assets/voices/recorded/\` می‌مانند و **وارد گیت نمی‌شوند** (حفظ حریم خصوصی).\n\n`;
for (const [r, name] of Object.entries(roles)) {
  const cs = CUES.filter((c) => c.who === r);
  md += `## نقش ${r}: ${name} — ${cs.length} جمله\n\n| # | شناسه | حالت | متن |\n|---|---|---|---|\n` + cs.map((c, i) => `| ${i + 1} | ${c.id} | ${c.tag} | ${c.text} |`).join('\n') + '\n\n';
}
fs.writeFileSync(new URL('../docs/VOICE_RECORDING_FA.md', import.meta.url), md); console.log('docs/VOICE_RECORDING_FA.md');

// فقط خطوط T برای ضبط سریع
const cs = CUES.filter((c) => c.who === 'T');
fs.writeFileSync(new URL('../docs/VOICE_T_LINES_FA.md', import.meta.url), `# دیالوگ‌های توسعه‌دهنده (${cs.length} جمله)\n\nیک ضبط پیوسته؛ بین جمله‌ها ۲ ثانیه سکوت. حالت لحن در پرانتز است و نخوانده می‌شود.\n\n` + cs.map((c, i) => `${i + 1}. (${c.tag}) ${c.text}`).join('\n') + '\n');
