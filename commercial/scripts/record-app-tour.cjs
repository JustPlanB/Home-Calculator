// ضبط ویدیوی واقعی گشت منوی اپ (نسخهٔ بازار، داده‌های ساختگی): فقط اشاره به بخش‌ها، بی ثبت دادهٔ واقعی.
// اجرا: HK_INDEX_FILE=<index بازار> NODE_PATH=$(npm root -g) node scripts/record-app-tour.cjs → assets/app-footage/video/tour-*/%04d.jpg + count.json (ادغام)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'assets/app-footage/video'), INDEX = 'file://' + (process.env.HK_INDEX_FILE || path.resolve(ROOT, '..', 'index.html'));
const sleep = (p, ms) => p.waitForTimeout(ms);
const MENU = async (p) => { await p.evaluate(() => openSideMenu()); await sleep(p, 600); };
const GROUP = async (p, g) => { await p.locator(`.hk-mg[data-g=${g}]`).click(); await sleep(p, 600); };
const ITEM = (p, t) => p.locator('.menu-item', { hasText: t }).first().click();
// هر قطعه: pre = آماده‌سازی بیرون از ضبط‌شده؛ act = کارهای دیدنی؛ dur = ثانیه
const { SEED } = require('./lib/app-seed.cjs');
const OPEN = async (p, g, it, wait = 1900) => { await ITEM(p, it); await sleep(p, wait); };
const PRE = (g) => async (p) => { await MENU(p); await GROUP(p, g); };
const CLIPS = {
  'tour-menu': { dur: 3.2, pre: async () => {}, act: async (p) => { await p.locator('#menuBtn,.menu-btn,[onclick*="SideMenu"]').first().click().catch(() => p.evaluate(() => openSideMenu())); await sleep(p, 1500); await GROUP(p, 'sections'); await sleep(p, 900); } },
  'tour-recurring': { dur: 2.6, pre: PRE('sections'), act: (p) => OPEN(p, 'sections', 'درآمدهای ثابت') },
  'tour-petty': { dur: 2.6, pre: PRE('sections'), act: (p) => OPEN(p, 'sections', 'تنخواه') },
  'tour-loan': { dur: 2.6, pre: PRE('sections'), act: (p) => OPEN(p, 'sections', 'قرض') },
  'tour-dong': { dur: 2.6, pre: PRE('sections'), act: (p) => OPEN(p, 'sections', 'دُنگ') },
  'tour-savings': { dur: 2.6, pre: PRE('sections'), act: (p) => OPEN(p, 'sections', 'پس‌انداز') },
  'tour-reminder': { dur: 2.6, pre: PRE('sections'), act: (p) => OPEN(p, 'sections', 'یادآور') },
  'tour-backup': { dur: 2.8, pre: PRE('data'), act: (p) => OPEN(p, 'data', 'پشتیبان‌گیری', 2200) },
  'tour-stats': { dur: 6.6, pre: PRE('reports'), act: async (p) => { await ITEM(p, 'آمار'); await sleep(p, 1300); for (const tb of ['هفتگی', 'ماهانه', 'سالانه', 'روزانه']) { await p.getByText(tb, { exact: true }).first().click().catch(() => {}); await sleep(p, 1200); } } },
  'tour-recap': { dur: 3.0, pre: PRE('reports'), act: (p) => OPEN(p, 'reports', 'ماهی که گذشت', 2400) },
  'tour-export': { dur: 2.6, pre: PRE('reports'), act: (p) => OPEN(p, 'reports', 'خروجی', 2000) },
  'tour-security': { dur: 2.6, pre: PRE('settings'), act: (p) => OPEN(p, 'settings', 'امنیت') },
  'tour-theme': { dur: 3.6, pre: PRE('settings'), act: async (p) => { await sleep(p, 600); await p.locator('.menu-theme-row').first().click(); await sleep(p, 2200); } },
  'tour-home': { dur: 2.6, pre: async () => {}, act: async (p) => { await sleep(p, 2000); } },
  'tour-balance': { dur: 8.2, pre: async () => {}, act: async (p) => { await sleep(p, 500); await p.click('#homeBalanceCircle'); await sleep(p, 1600); const cb = p.locator('#instantBalPanel input[type=checkbox], #instantBalPanel .ib-chk'); try { await cb.nth(0).click({ timeout: 1500 }); await sleep(p, 1500); await cb.nth(1).click({ timeout: 1500 }); } catch (e) {} await sleep(p, 3000); } },
};
const ONLY = process.env.HK_ONLY ? process.env.HK_ONLY.split(',') : null;
(async () => {
  const b = await chromium.launch(); const cf = path.join(OUT, 'count.json'); const count = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf)) : {};
  for (const [name, c] of Object.entries(CLIPS)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const dir = path.join(OUT, '_raw_' + name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir, size: { width: 412, height: 860 } } });
    await ctx.addInitScript(() => { ['bankSetupDone', 'tourDone', 'cardSwipeHintDone'].forEach((k) => localStorage.setItem('hesabKetabArchive_v5_' + k, '1')); });
    const p = await ctx.newPage(); try { await ctx.clock.setFixedTime(new Date('2026-06-10T10:00:00')); } catch (e) {}
    const t0 = Date.now(); await p.goto(INDEX); await sleep(p, 2500);
    await p.evaluate(SEED);
    await sleep(p, 600); await c.pre(p); const tAct = (Date.now() - t0) / 1000 - .05; await sleep(p, 250); await c.act(p); await sleep(p, 300); await ctx.close();
    const f = fs.readdirSync(dir).find((x) => x.endsWith('.webm')); const od = path.join(OUT, name); fs.rmSync(od, { recursive: true, force: true }); fs.mkdirSync(od, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-ss', String(tAct), '-t', String(c.dur), '-i', path.join(dir, f), '-vf', 'fps=30,scale=-2:960', '-q:v', '3', path.join(od, '%04d.jpg')], { stdio: 'ignore' }); fs.rmSync(dir, { recursive: true, force: true });
    count[name] = fs.readdirSync(od).length; console.log(name, count[name]);
  }
  fs.writeFileSync(cf, JSON.stringify(count)); await b.close();
})();
