// ضبط ویدیوی واقعی از رابط اپ (داده‌های ساختگی): جستجوی «تخم مرغ» (تایپ حرف‌به‌حرف) و فیلتر دسته.
// اجرا: NODE_PATH=$(npm root -g) node scripts/record-app-video.cjs → assets/app-footage/video/{search,filter}/%04d.jpg + count.json (۳۰fps)
const { chromium } = require('playwright'); const { SEED } = require('./lib/app-seed.cjs'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'assets/app-footage/video'), INDEX = 'file://' + (process.env.HK_INDEX_FILE || path.resolve(ROOT, '..', 'index.html'));
const DUR = { search: 3.6, filter: 3.4 }; // هم‌اندازهٔ نماهای S27/S28
async function setup(b, name) {
  const dir = path.join(OUT, '_raw_' + name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, recordVideo: { dir, size: { width: 412, height: 860 } } });
  await ctx.addInitScript(() => { ['bankSetupDone', 'tourDone', 'cardSwipeHintDone'].forEach((k) => localStorage.setItem('hesabKetabArchive_v5_' + k, '1')); });
  const p = await ctx.newPage(); try { await ctx.clock.setFixedTime(new Date('2026-06-10T10:00:00')); } catch (e) {} const t0 = Date.now(); await p.goto(INDEX); await p.waitForTimeout(2500);
  await p.evaluate(SEED); try { await p.evaluate(() => { openHomeMandeh(); }); } catch (e) {}
  await p.waitForTimeout(1200); await p.evaluate(() => { const h = document.querySelector('.bsr-handle'); h && h.click(); }); await p.waitForTimeout(900);
  return { ctx, p, dir, t0 };
}
async function finish(name, s, tAct) { await s.p.waitForTimeout(300); await s.ctx.close(); const f = fs.readdirSync(s.dir).find((x) => x.endsWith('.webm')); const od = path.join(OUT, name); fs.rmSync(od, { recursive: true, force: true }); fs.mkdirSync(od, { recursive: true });
  execFileSync('ffmpeg', ['-y', '-ss', String(tAct), '-t', String(DUR[name]), '-i', path.join(s.dir, f), '-vf', 'fps=30,scale=-2:960', '-q:v', '3', path.join(od, '%04d.jpg')], { stdio: 'ignore' }); fs.rmSync(s.dir, { recursive: true, force: true }); return fs.readdirSync(od).length; }
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch(); const count = {};
  { const s = await setup(b, 'search'); const tAct = (Date.now() - s.t0) / 1000 - .05; await s.p.waitForTimeout(350);
    await s.p.click('#balanceSearchInput'); for (const ch of 'تخم مرغ') { await s.p.keyboard.type(ch); await s.p.waitForTimeout(170); } await s.p.waitForTimeout(2500); s.rows = await s.p.evaluate(() => document.querySelectorAll('#search-result-body tr').length); console.log('search rows', s.rows); count.search = await finish('search', s, tAct); }
  { const s = await setup(b, 'filter'); const tAct = (Date.now() - s.t0) / 1000 - .05; await s.p.waitForTimeout(500);
    const info = await s.p.evaluate(() => { const e = document.getElementById('balanceSearchCat'); const o = [...e.options].find((x) => /خوراکی/.test(x.textContent)); e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); if (e._fancyRender) e._fancyRender(); return [o.textContent.trim(), document.querySelectorAll('#search-result-body tr').length]; }); console.log('filter', info);
    await s.p.waitForTimeout(2600); count.filter = await finish('filter', s, tAct); }
  const cf = path.join(OUT, 'count.json'); const old = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf)) : {}; fs.writeFileSync(cf, JSON.stringify({ ...old, ...count })); await b.close(); console.log(count);
})();
