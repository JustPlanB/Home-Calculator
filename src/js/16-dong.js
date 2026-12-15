    /* ===== ۱.۳.۸۷: دنگ — تقسیم خرج‌های مشترک با دوستان =====
       جدا از حساب‌کتاب (روی موجودی، درآمد و مخارج اثری ندارد)؛ در پشتیبان کامل ذخیره می‌شود.
       داده: { groups: [{ id, name, members:[{id,name}], expenses:[{id,desc,amount,payer,shares:{id:مبلغ},mode:'eq'|'uneq',y,m,d,at}], settles:[{id,from,to,amount,y,m,d,at}] }] }
       مانده هر نفر = پرداختی − سهم + پرداخت‌های تسویه‌ای که داده − تسویه‌هایی که گرفته؛ مثبت = طلبکار، منفی = بدهکار.
       کمترین جابه‌جایی: بیشترین بدهکار به بیشترین طلبکار (مثلاً اگر ۱ به ۲ و ۲ به ۳ هزار تومان بدهکار است، ۱ مستقیم به ۳ می‌دهد). */
    var HK_DONG_KEY = STORAGE_KEY + '_dong';
    function hkDongLoad() {
      var o = null;
      try { o = JSON.parse(localStorage.getItem(HK_DONG_KEY) || 'null'); } catch (e) { o = null; }
      if (!o || typeof o !== 'object') o = {};
      if (!Array.isArray(o.groups)) o.groups = [];
      o.groups.forEach(function (g) {
        if (!Array.isArray(g.members)) g.members = [];
        if (!Array.isArray(g.expenses)) g.expenses = [];
        if (!Array.isArray(g.settles)) g.settles = [];
      });
      return o;
    }
    function hkDongSave(d) { try { localStorage.setItem(HK_DONG_KEY, JSON.stringify(d)); } catch (e) { try { showToast('ذخیرهٔ دُنگ ممکن نشد', 'warn'); } catch (e2) {} }
      /* ۱.۳.۹۲: اسلاید دُنگ باکس هوشمند به‌روز شود */
      clearTimeout(hkDongSave._t); hkDongSave._t = setTimeout(function () { try { renderHomeCards(); } catch (eR) {} }, 300); }
    function hkDongId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    /* تقسیم مساوی به تومان درست؛ باقی‌ماندهٔ تقسیم به نفرات اول */
    function hkDongSplitEq(amount, ids) {
      var o = {}, n = ids.length; if (!n) return o;
      var base = Math.floor(amount / n), rem = amount - base * n;
      ids.forEach(function (id, i) { o[id] = base + (i < rem ? 1 : 0); });
      return o;
    }
    /* مانده فقط از خرج‌ها */
    function hkDongRaw(g) {
      var b = {};
      g.members.forEach(function (m) { b[m.id] = 0; });
      g.expenses.forEach(function (e) {
        if (b[e.payer] == null) b[e.payer] = 0;
        b[e.payer] += Number(e.amount) || 0;
        Object.keys(e.shares || {}).forEach(function (id) { if (b[id] == null) b[id] = 0; b[id] -= Number(e.shares[id]) || 0; });
      });
      return b;
    }
    /* ۱.۳.۸۸: پرداخت‌های لازم (از خرج‌ها) و وضعیت هر کدام: «پرداخت شد» اگر همان پرداخت (از، به، مبلغ) علامت خورده باشد */
    function hkDongPlan(g) {
      var used = {};
      return hkDongTransfers(hkDongRaw(g)).map(function (t) {
        var s = (g.settles || []).filter(function (x, i) { return !used[i] && x.from === t.from && x.to === t.to && Math.round(x.amount) === Math.round(t.amount) && (used[i] = 1); })[0];
        return { from: t.from, to: t.to, amount: t.amount, paid: !!s, sid: s ? s.id : '' };
      });
    }
    /* مانده با پرداخت‌های علامت‌خورده */
    /* ۱.۳.۸۸: نامساوی = تعداد نفرِ هر عضو (مثلاً با همسر و فرزند = ۳)؛ مبلغ به نسبت تقسیم و باقی‌ماندهٔ تومانی به بزرگ‌ترین کسرها */
    function hkDongSplitW(amount, ids, w) {
      var o = {}, tot = ids.reduce(function (t, id) { return t + Math.max(0, Number(w[id]) || 0); }, 0);
      if (!(tot > 0)) return hkDongSplitEq(amount, ids);
      var parts = ids.map(function (id) { var x = amount * Math.max(0, Number(w[id]) || 0) / tot; return { id: id, f: Math.floor(x), r: x - Math.floor(x) }; });
      var left = amount - parts.reduce(function (t, p) { return t + p.f; }, 0);
      parts.slice().sort(function (a, b) { return b.r - a.r; }).forEach(function (p) { if (left > 0) { p.f++; left--; } });
      parts.forEach(function (p) { if (p.f > 0) o[p.id] = p.f; });
      return o;
    }
    function hkDongBalances(g) {
      var b = hkDongRaw(g);
      hkDongPlan(g).forEach(function (t) { if (t.paid) { b[t.from] += t.amount; b[t.to] -= t.amount; } });
      return b;
    }
    /* کمترین تعداد پرداخت برای صاف شدن همه */
    function hkDongTransfers(bal) {
      var cr = [], db = [];
      Object.keys(bal).forEach(function (id) {
        var v = Math.round(Number(bal[id]) || 0);
        if (v > 0) cr.push({ id: id, v: v }); else if (v < 0) db.push({ id: id, v: -v });
      });
      cr.sort(function (a, b) { return b.v - a.v; }); db.sort(function (a, b) { return b.v - a.v; });
      var out = [], i = 0, j = 0;
      while (i < db.length && j < cr.length) {
        var x = Math.min(db[i].v, cr[j].v);
        if (x > 0) out.push({ from: db[i].id, to: cr[j].id, amount: x });
        db[i].v -= x; cr[j].v -= x;
        if (!db[i].v) i++;
        if (!cr[j].v) j++;
      }
      return out;
    }
    /* ۱.۳.۸۸: نام کاربر به‌جای «من» */
    function hkDongMe() { try { var n = (typeof hkMainTitle === 'function' && String(hkMainTitle() || '').trim()); return n || 'من'; } catch (e) { return 'من'; } }
    /* ۱.۳.۸۸: نفراتی که یک بار وارد شده‌اند (برای انتخاب سریع) */
    var HK_DONG_PEOPLE_KEY = STORAGE_KEY + '_dongPeople';
    function hkDongPeople() { try { var a = JSON.parse(localStorage.getItem(HK_DONG_PEOPLE_KEY) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x.trim(); }) : []; } catch (e) { return []; } }
    function hkDongPeopleSave(a) { try { localStorage.setItem(HK_DONG_PEOPLE_KEY, JSON.stringify(a)); } catch (e) {} }
    function hkDongPeopleAdd(names) { var a = hkDongPeople(), me = hkDongMe(); names.forEach(function (n) { n = String(n || '').trim(); if (n && n !== me && a.indexOf(n) < 0) a.push(n); }); hkDongPeopleSave(a); }
    function hkDongName(g, id) { var m = g.members.filter(function (x) { return x.id === id; })[0]; return m ? m.name : '؟'; }
    function hkDongTotal(g) { return g.expenses.reduce(function (t, e) { return t + (Number(e.amount) || 0); }, 0); }
    function hkDongToday() { var t = getTodayPersian(); return { y: t.y, m: t.m, d: t.d }; }
    function hkDongDate(x) { return (x && x.d && x.m) ? toPersianDigits(String(x.d)) + ' ' + MONTHS[x.m - 1] : ''; }
    function hkDongAmt(n) { return formatNum(Math.round(Number(n) || 0)); }
    function hkDongMoneyInput(inp) {
      inp.inputMode = 'numeric'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('enterkeyhint', 'done');
      inp.addEventListener('input', function () { var dg = toEnglishDigits(inp.value).replace(/[^0-9]/g, ''); inp.value = dg ? formatNum(parseInt(dg, 10)) : ''; });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { inp.blur(); } catch (eB) {} } });
    }
    function hkDongTextInput(inp, ph) {
      inp.type = 'text'; inp.className = 'hk-dg-in'; inp.placeholder = ph || ''; inp.setAttribute('enterkeyhint', 'done');
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { inp.blur(); } catch (eB) {} } });
    }
    /* متن اشتراک‌گذاری: خرج کل، وضعیت هر نفر و پرداخت‌های پیشنهادی */
    function hkDongShareText(g) {
      var bal = hkDongBalances(g), paid = {}, share = {};
      g.members.forEach(function (m) { paid[m.id] = 0; share[m.id] = 0; });
      g.expenses.forEach(function (e) {
        paid[e.payer] = (paid[e.payer] || 0) + (Number(e.amount) || 0);
        Object.keys(e.shares || {}).forEach(function (id) { share[id] = (share[id] || 0) + (Number(e.shares[id]) || 0); });
      });
      var L = ['دُنگ «' + g.name + '»', 'خرج کل: ' + hkDongAmt(hkDongTotal(g)) + ' تومان', ''];
      g.members.forEach(function (m) {
        var v = Math.round(bal[m.id] || 0);
        L.push(m.name + ': پرداخت ' + hkDongAmt(paid[m.id]) + ' · سهم ' + hkDongAmt(share[m.id]) + ' · ' + (v > 0 ? 'طلبکار ' + hkDongAmt(v) : v < 0 ? 'بدهکار ' + hkDongAmt(-v) : 'تسویه'));
      });
      var tr = hkDongPlan(g);
      L.push('');
      if (tr.length) { L.push('برای تسویه:'); tr.forEach(function (t) { L.push(hkDongName(g, t.from) + ' ← به ' + hkDongName(g, t.to) + ': ' + hkDongAmt(t.amount) + ' تومان' + (t.paid ? ' (پرداخت شد)' : '')); }); }
      else L.push('همه تسویه‌اند.');
      L.push('', 'حساب‌کتاب');
      return L.join('\n');
    }
    /* ۱.۳.۸۸+: اشتراک‌گذاری: متن، عکس یا PDF؛ بعد پنجرهٔ اشتراک خود گوشی */
    function hkDongShareText2(text, title) {
      var P = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.NativeFileExport;
      if (P && typeof P.shareText === 'function') return Promise.resolve(P.shareText({ text: text, title: title })).catch(function () { return hkDongShareTextWeb(text, title); });
      return hkDongShareTextWeb(text, title);
    }
    function hkDongShareTextWeb(text, title) {
      var copy = function () {
        try { navigator.clipboard.writeText(text).then(function () { showToast('متن دُنگ کپی شد'); }).catch(function () { showToast('اشتراک‌گذاری ممکن نشد', 'warn'); }); }
        catch (e) { showToast('اشتراک‌گذاری ممکن نشد', 'warn'); }
      };
      try { if (navigator.share) return navigator.share({ title: title, text: text }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); }); } catch (eS) {}
      copy(); return Promise.resolve();
    }
    function hkDongShareBlob(blob, filename, mime, title) {
      var P = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.NativeFileExport;
      var native = window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform();
      if (native && P && typeof P.shareBase64File === 'function') {
        return blobToBase64(blob).then(function (b64) { return P.shareBase64File({ filename: filename, mimeType: mime, data: b64, title: title, saveToDownloads: false }); });
      }
      try {
        if (navigator.canShare && typeof File !== 'undefined') {
          var f = new File([blob], filename, { type: mime });
          if (navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: title }).catch(function () {});
        }
      } catch (e) {}
      try { downloadBlob(blob, filename); } catch (eD) {}
      return Promise.resolve();
    }
    /* گزارش با همان جدول‌های خروجی PDF نرم‌افزار (سرصفحه، ردیف عنوان، سرستون تیره، ردیف جمع) */
    /* ۱.۴.۶: بخش دُنگ در خروجی اصلی (PDF)، با همان ظاهر بقیهٔ بخش‌ها */
    function hkDongExportHtml(g) {
      var E = escapeHtml, tot = 0, bal = hkDongBalances(g), tr = hkDongPlan(g);
      var h = '<div class="st">دُنگ — ' + E(g.name || '') + '</div><table><thead><tr><th style="width:24%">تاریخ</th><th>شرح</th><th style="width:16%">پرداخت‌کننده</th><th style="width:22%">بین</th><th style="width:16%">مبلغ</th></tr></thead><tbody>';
      g.expenses.slice().sort(function (a, b) { return ((a.y || 0) - (b.y || 0)) || ((a.m || 0) - (b.m || 0)) || ((a.d || 0) - (b.d || 0)); }).forEach(function (e) {
        var gs = ''; try { gs = hkGregStr(e.y, e.m, e.d); } catch (eG) {}
        tot += Number(e.amount) || 0;
        h += '<tr><td class="c">' + (e.y ? toPersianDigits(e.y + '/' + String(e.m).padStart(2, '0') + '/' + String(e.d).padStart(2, '0')) : '—') + (gs ? '<br><small>' + E(gs) + '</small>' : '') + '</td><td>' + E(e.desc || 'خرج') + '</td><td class="c">' + E(hkDongName(g, e.payer)) + '</td><td class="c">' + E(Object.keys(e.shares || {}).map(function (id) { return hkDongName(g, id); }).join('، ')) + '</td><td class="n">' + pdfMoney(e.amount) + '</td></tr>';
      });
      h += '<tr class="T"><td colspan="4">جمع خرج‌ها</td><td class="n">' + pdfMoney(tot) + '</td></tr></tbody></table>';
      h += '<table><thead><tr><th>نفر</th><th style="width:30%">وضعیت</th></tr></thead><tbody>' + g.members.map(function (m) { var v = Math.round(bal[m.id] || 0); return '<tr><td>' + E(m.name) + '</td><td class="n">' + (v > 0 ? 'طلبکار ' + pdfMoney(v) : v < 0 ? 'بدهکار ' + pdfMoney(-v) : 'تسویه') + '</td></tr>'; }).join('') + '</tbody></table>';
      if (tr.length) h += '<table><thead><tr><th>برای تسویه</th><th style="width:18%">مبلغ</th><th style="width:18%">وضعیت</th></tr></thead><tbody>' + tr.map(function (t) { return '<tr><td>«' + E(hkDongName(g, t.from)) + '» به «' + E(hkDongName(g, t.to)) + '»</td><td class="n">' + pdfMoney(t.amount) + '</td><td class="c">' + (t.paid ? 'پرداخت شد' : 'پرداخت نشده') + '</td></tr>'; }).join('') + '</tbody></table>';
      return h;
    }
    try { window.hkDongExportHtml = hkDongExportHtml; } catch (eDx) {}
    function hkDongReportHtml(g) {
      var esc = escapeHtml, amt = function (n) { return hkDongAmt(n); };
      var bal = hkDongBalances(g), plan = hkDongPlan(g), paid = {}, share = {};
      g.members.forEach(function (m) { paid[m.id] = 0; share[m.id] = 0; });
      g.expenses.forEach(function (e) { paid[e.payer] = (paid[e.payer] || 0) + (Number(e.amount) || 0); Object.keys(e.shares || {}).forEach(function (id) { share[id] = (share[id] || 0) + (Number(e.shares[id]) || 0); }); });
      var td = hkDongToday(), total = hkDongTotal(g), openAmt = plan.reduce(function (t, x) { return t + (x.paid ? 0 : x.amount); }, 0);
      var h = '<div class="pdf-page hk-dg-rep" style="height:auto;min-height:0;padding-bottom:26px">';
      h += '<div class="hd"><h1>دُنگ «' + esc(g.name) + '»</h1><div class="sub">' + toPersianDigits(String(td.d)) + ' ' + MONTHS[td.m - 1] + ' ' + toPersianDigits(String(td.y)) + '<br>حساب‌کتاب</div></div>';
      h += '<div class="pb"><div class="kpis"><div class="kpi"><div class="l">خرج کل</div><div class="v">' + amt(total) + '</div></div><div class="kpi"><div class="l">اعضا</div><div class="v" style="direction:rtl">' + toPersianDigits(String(g.members.length)) + ' نفر</div></div><div class="kpi"><div class="l">تسویه‌نشده</div><div class="v">' + amt(openAmt) + '</div></div></div></div>';
      h += '<div class="pb sec"><div class="st exp">خرج‌ها</div><table><thead><tr><th style="width:6%">#</th><th>شرح</th><th style="width:20%">پرداخت‌کننده</th><th style="width:14%">بین</th><th style="width:20%">مبلغ</th></tr></thead><tbody>';
      g.expenses.forEach(function (e, i) {
        var n = Object.keys(e.shares || {}).length;
        h += '<tr><td class="c">' + toPersianDigits(String(i + 1)) + '</td><td>' + esc(e.desc || 'خرج') + (hkDongDate(e) ? ' <small style="color:#666">· ' + hkDongDate(e) + '</small>' : '') + '</td><td class="c">' + esc(hkDongName(g, e.payer)) + '</td><td class="c">' + toPersianDigits(String(n)) + ' نفر</td><td class="n">' + amt(e.amount) + '</td></tr>';
      });
      if (!g.expenses.length) h += '<tr class="dim"><td colspan="5" class="c">خرجی ثبت نشده</td></tr>';
      h += '<tr class="T"><td colspan="4">جمع</td><td class="n">' + amt(total) + '</td></tr></tbody></table></div>';
      h += '<div class="pb sec"><div class="st acc">وضعیت هر نفر</div><table><thead><tr><th>نام</th><th style="width:22%">پرداختی</th><th style="width:22%">سهم</th><th style="width:26%">مانده</th></tr></thead><tbody>';
      g.members.forEach(function (m) {
        var v = Math.round(bal[m.id] || 0);
        h += '<tr><td>' + esc(m.name) + '</td><td class="n">' + amt(paid[m.id]) + '</td><td class="n">' + amt(share[m.id]) + '</td><td class="c hk-dgr-' + (v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero') + '">' + (v > 0 ? 'طلبکار ' + amt(v) : v < 0 ? 'بدهکار ' + amt(-v) : 'تسویه') + '</td></tr>';
      });
      h += '</tbody></table></div>';
      h += '<div class="pb sec"><div class="st led">برای تسویه</div><table><thead><tr><th>از</th><th>به</th><th style="width:24%">مبلغ</th><th style="width:22%">وضعیت</th></tr></thead><tbody>';
      plan.forEach(function (t) {
        h += '<tr><td>' + esc(hkDongName(g, t.from)) + '</td><td>' + esc(hkDongName(g, t.to)) + '</td><td class="n">' + amt(t.amount) + '</td><td class="c hk-dgr-' + (t.paid ? 'pos' : 'neg') + '">' + (t.paid ? 'پرداخت شد' : 'پرداخت نشده') + '</td></tr>';
      });
      if (!plan.length) h += '<tr class="dim"><td colspan="4" class="c">همه تسویه‌اند</td></tr>';
      h += '</tbody></table></div></div>';
      return h;
    }
    /* ۱.۳.۹۰: رنگ‌های گزارش دُنگ همان رنگ‌های ثابت نرم‌افزار: سبز درآمد #CCFF00، نارنجی مخارج #ff6b4a، آبی #08b5f5 */
    var HK_DONG_REP_CSS = '.hk-dg-rep .st.exp{border-right-color:#ff6b4a;}.hk-dg-rep .st.acc{border-right-color:#08b5f5;}.hk-dg-rep .st.led{border-right-color:#CCFF00;}.hk-dg-rep .pb.sec{border-top-color:#08b5f5;}' +
      '.hk-dg-rep td.hk-dgr-pos{background:#CCFF00;color:#111;font-weight:700;}.hk-dg-rep td.hk-dgr-neg{background:#ff6b4a;color:#111;font-weight:700;}.hk-dg-rep td.hk-dgr-zero{color:#555;font-weight:700;}';
    /* ساخت تصویر گزارش (همان روش خروجی PDF: SVG ← بوم) */
    function hkDongReportCanvas(g, htmlFn) {
      var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
      return ready.then(function () {
        var css = pdfStyleCss() + HK_DONG_REP_CSS, html = (htmlFn || hkDongReportHtml)(g), SCALE = 2;
        var probe = document.createElement('div'); probe.className = 'pdf-root'; probe.setAttribute('dir', 'rtl');
        probe.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + PDF_W + 'px;visibility:hidden;';
        probe.innerHTML = '<style>' + css + '</style>' + html; document.body.appendChild(probe);
        var H = Math.ceil(probe.querySelector('.hk-dg-rep').getBoundingClientRect().height) + 4; probe.remove();
        var holder = document.createElement('div'); holder.className = 'pdf-root'; holder.setAttribute('dir', 'rtl'); holder.innerHTML = html;
        var st = document.createElement('style'); st.textContent = css; holder.insertBefore(st, holder.firstChild);
        var xhtml = new XMLSerializer().serializeToString(holder);
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + PDF_W + '" height="' + H + '"><foreignObject width="100%" height="100%">' + xhtml + '</foreignObject></svg>';
        return new Promise(function (res, rej) {
          var img = new Image();
          img.onload = function () {
            var c = document.createElement('canvas'); c.width = PDF_W * SCALE; c.height = H * SCALE;
            var x = c.getContext('2d', { alpha: false }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
            x.setTransform(SCALE, 0, 0, SCALE, 0, 0); x.drawImage(img, 0, 0);
            /* فضای سفید اضافهٔ پایین برداشته می‌شود (۲۶ پیکسل حاشیه می‌ماند) */
            try {
              var d = x.getImageData(0, 0, c.width, c.height).data, last = 0;
              for (var yy = c.height - 1; yy >= 0 && !last; yy--) { var o = yy * c.width * 4; for (var xx = 0; xx < c.width; xx += 3) { var q = o + xx * 4; if (d[q] < 245 || d[q + 1] < 245 || d[q + 2] < 245) { last = yy; break; } } }
              var nh = Math.min(c.height, last + 26 * SCALE);
              if (last && nh < c.height - 4) { var c2 = document.createElement('canvas'); c2.width = c.width; c2.height = nh; var x2 = c2.getContext('2d', { alpha: false }); x2.drawImage(c, 0, 0); c = c2; H = nh / SCALE; }
            } catch (eCrop) {}
            res({ canvas: c, w: PDF_W, h: H });
          };
          img.onerror = function () { rej(new Error('svg')); };
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        });
      });
    }
    function hkDongReportBlob(g, kind, htmlFn) {
      return hkDongReportCanvas(g, htmlFn).then(function (r) {
        if (kind === 'png') return new Promise(function (res) { r.canvas.toBlob(function (b) { res(b); }, 'image/png'); });
        var bin = atob(r.canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), jpg = new Uint8Array(bin.length);
        for (var k = 0; k < bin.length; k++) jpg[k] = bin.charCodeAt(k);
        var pw = 595.28, ph = Math.max(200, pw * r.h / r.w);
        return buildSimpleImagePdf([{ jpg: jpg, w: r.canvas.width, h: r.canvas.height }], pw, ph);
      });
    }
    function hkDongShare(g, kind) {
      var title = 'دُنگ ' + g.name, base = 'dong-' + String(g.name || 'group').replace(/[\\/:*?"<>|\s]+/g, '-');
      if (!kind || kind === 'text') return hkDongShareText2(hkDongShareText(g), title);
      /* ۱.۴.۱۴: PDF = همان خروجی منوی گزارش‌ها برای همین گروه (گروه بی خرج: گزارش ساده) */
      if (kind === 'pdf' && g.expenses && g.expenses.length) return hkShareExportPdf('dong', { dong: [g.id] });
      if (kind === 'photo' && g.expenses && g.expenses.length) return hkShareExportImage('dong', { dong: [g.id] }, '', title);
      showToast(kind === 'pdf' ? 'در حال ساخت PDF…' : 'در حال ساخت عکس…');
      return hkDongReportBlob(g, kind).then(function (blob) {
        if (!blob || !blob.size) throw new Error('empty');
        return hkDongShareBlob(blob, base + (kind === 'pdf' ? '.pdf' : '.png'), kind === 'pdf' ? 'application/pdf' : 'image/png', title);
      }).catch(function () { showToast('ساخت فایل ممکن نشد', 'warn'); });
    }
    /* باکس عمودی کوچک بالا و سمت راستِ دکمهٔ اشتراک‌گذاری */
    function hkDongShareMenu(btn, g, shareFn) {
      var old = document.getElementById('hkDongShareMenu'); if (old) { old.remove(); return; }
      /* ۱.۳.۹۳: ظاهر همان پنجرهٔ «پیوست» در ثبت تراکنش: هر گزینه آیکون + نام، با خط جداکننده */
      var m = document.createElement('div'); m.id = 'hkDongShareMenu'; m.className = 'hk-attpop hk-dg-shpop';
      var ICO = {
        text: '<svg class="hk-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 12h6M10 15.5h6M10 19h4"/></svg>',
        png: HK_ICON_GAL,
        pdf: '<svg class="hk-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M9.5 17v-4h1.3a1.2 1.2 0 0 1 0 2.4H9.5M13.5 13v4M13.5 13h1.8M13.5 15h1.4"/></svg>'
      };
      [['text', 'متن'], ['png', 'عکس'], ['pdf', 'PDF']].forEach(function (o) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'hk-dg-shmb'; b.dataset.k = o[0]; b.innerHTML = ICO[o[0]] + '<span>' + o[1] + '</span>';
        b.onclick = function (e) { e.stopPropagation(); m.remove(); (shareFn || hkDongShare)(g, o[0]); };
        m.appendChild(b);
      });
      document.body.appendChild(m);
      var r = btn.getBoundingClientRect(), mr = { width: m.offsetWidth, height: m.offsetHeight }; /* اندازهٔ واقعی (بی اثر حرکت باز شدن) */
      m.style.left = Math.max(8, Math.round(r.right - mr.width)) + 'px';
      /* ۱.۴.۶: رو به پایین (زیر آیکون روی کارت گروه)؛ فقط اگر جا نبود رو به بالا */
      m.style.top = Math.round(r.bottom + 6 + mr.height <= innerHeight - 8 ? r.bottom + 6 : Math.max(8, r.top - mr.height - 6)) + 'px';
      requestAnimationFrame(function () { m.classList.add('in'); });
      var close = function (e) { if (!m.contains(e.target) && e.target !== btn) { m.remove(); document.removeEventListener('pointerdown', close, true); } };
      setTimeout(function () { document.addEventListener('pointerdown', close, true); }, 0);
    }

    /* ---------- نما ---------- */
    var _hkDongView = { gid: '' };
    function openDongModal(gid) {
      try { closeSideMenu(); } catch (e) {}
      var old = document.getElementById('hkDong'); if (old) old.remove();
      var ov = document.createElement('div'); ov.id = 'hkDong'; ov.className = 'modal-overlay open hk-dong'; ov.setAttribute('data-hk-back', '1');
      ov.style.cssText = 'z-index:100500;display:flex;align-items:center;justify-content:center;';
      var bx = document.createElement('div'); bx.className = 'modal-box hk-dg-box'; ov.appendChild(bx);
      /* «بازگشت»: از گروه به فهرست، از فهرست بسته شود */
      ov._hkCancel = function () { if (_hkDongView.gid) { _hkDongView.gid = ''; hkDongRender(); } else ov.remove(); };
      ov.addEventListener('click', function (e) { if (e.target === ov) ov._hkCancel(); });
      document.body.appendChild(ov);
      _hkDongView.gid = (typeof gid === 'string' && gid) ? gid : ''; /* ۱.۳.۹۲: از اسلاید باکس هوشمند مستقیم همان گروه */
      hkDongRender();
    }
    /* ۱.۳.۹۲: اسلاید باکس هوشمند: بدهی‌های تسویه‌نشدهٔ همهٔ گروه‌های دُنگ؛ اگر چیزی نمانده، اسلاید نشان داده نمی‌شود.
       زدن روی هر خط = همان گروه باز می‌شود */
    function hkDongOpenDebts() {
      var out = [];
      try { hkDongLoad().groups.forEach(function (g) { hkDongPlan(g).forEach(function (t) { if (!t.paid && t.amount > 0) out.push({ g: g, t: t }); }); }); } catch (e) {}
      return out;
    }
    function spPageDong() {
      var L = hkDongOpenDebts(); if (!L.length) return null;
      var tot = L.reduce(function (s, x) { return s + (Number(x.t.amount) || 0); }, 0);
      var items = ['<div class="sp-row"><span class="sp-l neg">تسویه‌نشده</span><span class="sp-v neg">' + spAmt(tot) + '</span></div>'];
      L.forEach(function (x) {
        items.push('<div class="sp-tip sp-dong-r" data-dong="' + escapeHtml(x.g.id) + '"><b class="sp-dong-g">' + spEsc(x.g.name || 'دُنگ') + '</b> · «' + spEsc(hkDongName(x.g, x.t.from)) + '» به «' + spEsc(hkDongName(x.g, x.t.to)) + '» <b class="neg">' + spAmt(x.t.amount) + '</b></div>');
      });
      return spHead('دُنگ — بدهی‌های تسویه‌نشده') + '<div class="sp-scroll sp-free">' + spItems(items) + '</div>';
    }
    function spTapDong(title, tgt) {
      var r = tgt && tgt.closest && tgt.closest('[data-dong]'), gid = r ? r.getAttribute('data-dong') : '';
      if (!gid) { var L = hkDongOpenDebts(); gid = L.length ? L[0].g.id : ''; }
      openDongModal(gid);
    }
    try { window.spPageDong = spPageDong; window.spTapDong = spTapDong; } catch (eWd) {}
    function closeDongModal() { var ov = document.getElementById('hkDong'); if (ov) ov.remove(); }
    function hkDongRender() {
      var ov = document.getElementById('hkDong'); if (!ov) return;
      var bx = ov.querySelector('.hk-dg-box'), D = hkDongLoad();
      var g = _hkDongView.gid && D.groups.filter(function (x) { return x.id === _hkDongView.gid; })[0];
      if (!g) { _hkDongView.gid = ''; hkDongRenderList(bx, D); } else hkDongRenderGroup(bx, D, g);
      /* ۱.۴.۴: سربرگ صفحه در همان لحظهٔ چیدن ساخته شود، نه یک فریم بعد (محتوا ۲۰ تا ۳۳ پیکسل می‌پرید) */
      try { if (ov.classList.contains('hk-page') && typeof window.hkPageDecorate === 'function') window.hkPageDecorate(ov); } catch (ePd) {}
    }
    function hkDongRenderList(bx, D) {
      var h = '<div class="hk-dg-t">دُنگ</div><div class="hk-dg-intro">خرج‌های مشترک (سفر، مهمانی، خانهٔ دانشجویی و …) را بین دوستان تقسیم کنید. جداست و روی حساب‌کتاب شما اثری ندارد.</div><div class="hk-dg-list">';
      if (!D.groups.length) h += '<div class="hk-dg-empty">هنوز گروهی نساخته‌اید.</div>';
      D.groups.forEach(function (g) {
        var tr = hkDongPlan(g), open = tr.reduce(function (t, x) { return t + (x.paid ? 0 : x.amount); }, 0);
        /* ۱.۳.۹۴: مداد ویرایش و × حذف روی همین کارت فهرست گروه‌ها، کنار هم سمت چپ (مثل باکس بستهٔ رابطه در منوی قرض) */
        h += '<div role="button" tabindex="0" class="hk-dg-card" data-g="' + escapeHtml(g.id) + '"><b>' + escapeHtml(g.name) + '</b><span class="hk-dg-sub">' + toPersianDigits(String(g.members.length)) + ' نفر · خرج کل ' + hkDongAmt(hkDongTotal(g)) + '</span>' +
          '<span class="hk-dg-st ' + (open ? 'open' : 'done') + '">' + (open ? 'تسویه‌نشده: ' + hkDongAmt(open) : (g.expenses.length ? 'تسویه است' : 'بدون خرج')) + '</span>' +
          '<span class="hk-dg-cacts"><button type="button" class="hk-dg-ico hk-dg-shr" aria-label="اشتراک‌گذاری"><svg class="hk-dg-shico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6"/></svg></button><button type="button" class="hk-dg-ico hk-dg-edit" aria-label="ویرایش اعضا و نام">' + HK_EDIT_SVG + '</button>' +
          '<button type="button" class="hk-dg-ico hk-dg-del hk-del-x" aria-label="حذف گروه">' + HK_DEL_X + '</button></span></div>';
      });
      /* ۱.۴.۰: مثل «تنخواه جدید»: فیلد «گروه جدید» + افزودن (دکمهٔ «گروه تازه» برداشته شد) */
      /* ۱.۴.۳: «گروه جدید» زیر آخرین گروه با آیکون بعلاوه (بی دکمهٔ افزودن/بستن) */
      h += '</div><div class="hk-newf"><input type="text" class="family-input hk-newf-in hk-dg-newin" dir="rtl" maxlength="30" enterkeyhint="done" placeholder="گروه جدید (مثلاً: سفر شمال)">' +
        '<button type="button" class="hk-newf-add hk-dg-new" aria-label="افزودن گروه"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>';
      bx.innerHTML = h;
      bx.querySelectorAll('.hk-dg-card').forEach(function (c) {
        var gid = c.getAttribute('data-g'), g = D.groups.filter(function (x) { return x.id === gid; })[0];
        c.onclick = function () { _hkDongView.gid = gid; hkDongRender(); };
        c.querySelector('.hk-dg-edit').onclick = function (e) { e.stopPropagation(); hkDongGroupEditor(gid); };
        /* ۱.۴.۵: اشتراک‌گذاری همین گروه از روی کارتش (کنار مداد)؛ دکمهٔ اشتراک‌گذاری داخل گروه برداشته شد */
        c.querySelector('.hk-dg-shr').onclick = function (e) { e.stopPropagation(); if (g) hkDongShareMenu(c.querySelector('.hk-dg-shr'), g); };
        c.querySelector('.hk-dg-del').onclick = function (e) {
          e.stopPropagation();
          askConfirm('گروه «' + (g ? g.name : '') + '» با همهٔ خرج‌هایش حذف شود؟', function () {
            var D2 = hkDongLoad(); D2.groups = D2.groups.filter(function (x) { return x.id !== gid; });
            hkDongSave(D2); _hkDongView.gid = ''; hkDongRender();
          });
        };
      });
      var _ngIn = bx.querySelector('.hk-dg-newin');
      var _ng = function () { var v = String(_ngIn.value || '').trim(); _ngIn.value = ''; hkDongGroupEditor(null, v); };
      bx.querySelector('.hk-dg-new').onclick = _ng;
      _ngIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); _ng(); } });
    }
    function hkDongRenderGroup(bx, D, g) {
      var bal = hkDongBalances(g), tr = hkDongPlan(g);
      /* ۱.۳.۹۴: ویرایش و حذف گروه از کارت فهرست گروه‌ها (داخل باکس گروه فقط نام) */
      var h = '<div class="hk-dg-t">' + escapeHtml(g.name) + '</div>';
      h += '<div class="hk-dg-sum"><span>خرج کل</span><b>' + hkDongAmt(hkDongTotal(g)) + ' <small>تومان</small></b></div>';
      /* ۱.۴.۲: «برای تسویه» بالای «وضعیت هر نفر» */
      h += '<div class="hk-dg-h">برای تسویه</div><div class="hk-dg-tr">';
      if (!tr.length) h += '<div class="hk-dg-empty">' + (g.expenses.length ? 'همه تسویه‌اند.' : 'هنوز خرجی ثبت نشده.') + '</div>';
      tr.forEach(function (t, i) {
        /* ۱.۳.۸۸: پیش‌فرض نارنجی «پرداخت نشده»؛ یک ضربه = سبز «پرداخت شد»، ضربهٔ دوباره = برگشت (بی پیام تأیید) */
        h += '<div class="hk-dg-row hk-dg-pay' + (t.paid ? ' paid' : '') + '"><span><b>' + escapeHtml(hkDongName(g, t.from)) + '</b> ← به <b>' + escapeHtml(hkDongName(g, t.to)) + '</b></span><span class="hk-dg-pa">' + hkDongAmt(t.amount) + '</span><button type="button" class="hk-dg-paid' + (t.paid ? ' on' : '') + '" data-i="' + i + '">' + (t.paid ? 'پرداخت شد' : 'پرداخت نشده') + '</button></div>';
      });
      h += '</div><div class="hk-dg-h">وضعیت هر نفر</div><div class="hk-dg-bal">';
      g.members.forEach(function (m) {
        var v = Math.round(bal[m.id] || 0);
        h += '<div class="hk-dg-row"><span>' + escapeHtml(m.name) + '</span><b class="' + (v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero') + '">' + (v > 0 ? 'طلبکار ' + hkDongAmt(v) : v < 0 ? 'بدهکار ' + hkDongAmt(-v) : 'تسویه') + '</b></div>';
      });
      h += '</div><div class="hk-dg-h">خرج‌ها</div><div class="hk-dg-exp">';
      if (!g.expenses.length) h += '<div class="hk-dg-empty">با «خرج جدید» اولین خرج را ثبت کنید.</div>';
      g.expenses.slice().reverse().forEach(function (e) {
        var n = Object.keys(e.shares || {}).length;
        h += '<button type="button" class="hk-dg-row hk-dg-e" data-e="' + escapeHtml(e.id) + '"><span class="hk-dg-ed"><b>' + escapeHtml(e.desc || 'خرج') + '</b><small>' + escapeHtml(hkDongName(g, e.payer)) + ' پرداخت کرد · بین ' + toPersianDigits(String(n)) + ' نفر' + (e.mode && e.mode !== 'eq' ? ' (نامساوی)' : '') + (hkDongDate(e) ? ' · ' + hkDongDate(e) : '') + '</small></span><span class="hk-dg-pa">' + hkDongAmt(e.amount) + '</span></button>';
      });
      /* ۱.۳.۹۳: «خرج جدید»؛ کنار «اشتراک‌گذاری» آیکون سه نقطهٔ به‌هم‌وصل */
      h += '</div><div class="hk-rax-acts hk-dg-acts"><button type="button" class="modal-btn yes hk-dg-add">خرج جدید</button><button type="button" class="modal-btn hk-dg-share"><svg class="hk-dg-shico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6"/></svg>اشتراک‌گذاری</button></div>'; /* ۱.۳.۸۹: «بازگشت» برداشته شد (برگشت گوشی یا بیرون باکس) */
      bx.innerHTML = h;
      bx.querySelectorAll('.hk-dg-paid').forEach(function (b) {
        b.onclick = function () {
          var t = tr[+b.getAttribute('data-i')]; if (!t) return;
          var D2 = hkDongLoad(), g2 = D2.groups.filter(function (x) { return x.id === g.id; })[0]; if (!g2) return;
          if (t.paid) g2.settles = g2.settles.filter(function (s) { return s.id !== t.sid; });
          else { var td = hkDongToday(); g2.settles.push({ id: hkDongId('s'), from: t.from, to: t.to, amount: t.amount, y: td.y, m: td.m, d: td.d, at: Date.now() }); }
          hkDongSave(D2); hkDongRender();
        };
      });
      bx.querySelectorAll('.hk-dg-e').forEach(function (b) { b.onclick = function () { hkDongExpenseEditor(g.id, b.getAttribute('data-e')); }; });
      bx.querySelector('.hk-dg-add').onclick = function () {
        if (g.members.length < 2) { showToast('اول دست‌کم دو نفر به گروه اضافه کنید'); hkDongGroupEditor(g.id); return; }
        hkDongExpenseEditor(g.id, null);
      };
      bx.querySelector('.hk-dg-share').onclick = function (e) { e.stopPropagation(); hkDongShareMenu(bx.querySelector('.hk-dg-share'), g); };
          }
    /* پنجرهٔ کوچک روی دنگ (ساخت/ویرایش گروه، خرج) */
    function hkDongSheet(title) {
      var old = document.getElementById('hkDongEd'); if (old) old.remove();
      var ov = document.createElement('div'); ov.id = 'hkDongEd'; ov.className = 'modal-overlay open'; ov.setAttribute('data-hk-back', '1');
      ov.style.cssText = 'z-index:100520;display:flex;align-items:center;justify-content:center;';
      var bx = document.createElement('div'); bx.className = 'modal-box hk-dg-box hk-dg-edbox'; ov.appendChild(bx);
      bx.innerHTML = '<div class="hk-dg-t">' + escapeHtml(title) + '</div>';
      ov._hkCancel = function () { ov.remove(); };
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      document.body.appendChild(ov);
      return { ov: ov, bx: bx };
    }
    function hkDongGroupEditor(gid, preName) {
      var D = hkDongLoad(), g0 = gid && D.groups.filter(function (x) { return x.id === gid; })[0];
      var st = { name: g0 ? g0.name : String(preName || '').trim(), members: g0 ? g0.members.map(function (m) { return { id: m.id, name: m.name }; }) : [{ id: hkDongId('m'), name: hkDongMe() }] };
      var used = {};
      if (g0) {
        g0.expenses.forEach(function (e) { used[e.payer] = 1; Object.keys(e.shares || {}).forEach(function (id) { used[id] = 1; }); });
        g0.settles.forEach(function (s) { used[s.from] = 1; used[s.to] = 1; });
      }
      var sh = hkDongSheet(g0 ? 'اعضا و نام گروه' : 'گروه جدید'), bx = sh.bx;
      bx.classList.add('hk-dg-kb');
      /* ۱.۳.۸۸: صفحه‌کلید در طول تایپ نام گروه و نفرات باز می‌ماند (Enter و دکمه‌ها فوکوس را نمی‌گیرند)؛ پایان کار فقط با «ثبت» */
      var keep = function (el) { el.addEventListener('mousedown', function (e) { e.preventDefault(); }); el.addEventListener('touchstart', function () { el._hkKeep = Date.now(); }, { passive: true }); };
      var nm = document.createElement('input'); nm.type = 'text'; nm.className = 'hk-dg-in'; nm.placeholder = 'نام گروه (مثلاً سفر شمال)'; nm.value = st.name; nm.maxLength = 30; nm.setAttribute('enterkeyhint', 'next');
      var lab = document.createElement('div'); lab.className = 'hk-dg-h'; lab.textContent = 'اعضا';
      var chips = document.createElement('div'); chips.className = 'hk-dg-chips';
      var saved = document.createElement('div'); saved.className = 'hk-dg-saved';
      var addRow = document.createElement('div'); addRow.className = 'hk-dg-addm';
      var mi = document.createElement('input'); mi.type = 'text'; mi.className = 'hk-dg-in'; mi.placeholder = 'نام نفر تازه'; mi.maxLength = 20; mi.setAttribute('enterkeyhint', 'enter');
      /* ۱.۴.۳: افزودن نفر با آیکون بعلاوه جلوی فیلد (مثل نام بانک دلخواه) */
      var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'hk-newf-add hk-dg-addb'; mb.setAttribute('aria-label', 'افزودن نفر'); mb.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'; keep(mb);
      var err = document.createElement('div'); err.className = 'sp-pick-err';
      addRow.appendChild(mi); addRow.appendChild(mb);
      var norm = function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); };
      var drawSaved = function () {
        saved.innerHTML = '';
        hkDongPeople().filter(function (n) { return !st.members.some(function (m) { return norm(m.name) === norm(n); }); }).forEach(function (n) {
          var c = document.createElement('span'); c.className = 'hk-dg-pp';
          var b = document.createElement('button'); b.type = 'button'; b.className = 'hk-dg-ppb'; b.textContent = n; keep(b);
          b.onclick = function () { st.members.push({ id: hkDongId('m'), name: n }); drawChips(); drawSaved(); };
          var x = document.createElement('button'); x.type = 'button'; x.className = 'hk-del-x hk-dg-ppx'; x.textContent = HK_DEL_X; x.setAttribute('aria-label', 'حذف از فهرست'); keep(x);
          x.onclick = function (e) { e.stopPropagation(); hkDongPeopleSave(hkDongPeople().filter(function (q) { return q !== n; })); drawSaved(); };
          c.appendChild(b); c.appendChild(x); saved.appendChild(c);
        });
        saved.style.display = saved.children.length ? '' : 'none';
      };
      var drawChips = function () {
        chips.innerHTML = '';
        st.members.forEach(function (m) {
          var c = document.createElement('span'); c.className = 'hk-dg-chip'; c.innerHTML = '<span>' + escapeHtml(m.name) + '</span>';
          if (!used[m.id]) {
            var x = document.createElement('button'); x.type = 'button'; x.className = 'hk-del-x hk-dg-chipx'; x.textContent = HK_DEL_X; x.setAttribute('aria-label', 'حذف'); keep(x);
            x.onclick = function () { st.members = st.members.filter(function (q) { return q !== m; }); drawChips(); drawSaved(); };
            c.appendChild(x);
          }
          chips.appendChild(c);
        });
      };
      var addMember = function () {
        var v = norm(mi.value); if (!v) return;
        if (st.members.some(function (m) { return norm(m.name) === v; })) { err.textContent = 'این نام در گروه هست'; return; }
        err.textContent = ''; st.members.push({ id: hkDongId('m'), name: v }); mi.value = ''; drawChips(); drawSaved();
        try { mi.focus({ preventScroll: true }); } catch (eF) {}
      };
      mb.onclick = addMember;
      mi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addMember(); } });
      nm.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { mi.focus({ preventScroll: true }); } catch (eF) {} } });
      var acts = document.createElement('div'); acts.className = 'hk-rax-acts hk-dg-acts';
      acts.innerHTML = '<button type="button" class="modal-btn yes hk-dg-ok">ثبت</button><button type="button" class="modal-btn no hk-dg-no">انصراف</button>';
      [nm, lab, chips, saved, addRow, err, acts].forEach(function (el) { bx.appendChild(el); });
      drawChips(); drawSaved();
      setTimeout(function () { try { (g0 ? mi : nm).focus({ preventScroll: true }); } catch (eF) {} }, 30);
      acts.querySelector('.hk-dg-no').onclick = function () { sh.ov.remove(); };
      acts.querySelector('.hk-dg-ok').onclick = function () {
        if (norm(mi.value)) addMember();
        var name = norm(nm.value);
        if (!name) { err.textContent = 'نام گروه را بنویسید'; try { nm.focus(); } catch (eF) {} return; }
        if (st.members.length < 2) { err.textContent = 'دست‌کم دو نفر لازم است'; return; }
        hkDongPeopleAdd(st.members.map(function (m) { return m.name; }));
        var D2 = hkDongLoad(), g2 = gid && D2.groups.filter(function (x) { return x.id === gid; })[0];
        if (g2) { g2.name = name; g2.members = st.members; }
        else { g2 = { id: hkDongId('g'), name: name, members: st.members, expenses: [], settles: [], at: Date.now() }; D2.groups.push(g2); }
        hkDongSave(D2); sh.ov.remove(); _hkDongView.gid = g0 ? _hkDongView.gid : g2.id; hkDongRender(); /* ۱.۳.۹۴: ویرایش از فهرست = در همان فهرست بماند */
      };
    }
    function hkDongExpenseEditor(gid, eid) {
      var D = hkDongLoad(), g = D.groups.filter(function (x) { return x.id === gid; })[0]; if (!g) return;
      var e0 = eid && g.expenses.filter(function (x) { return x.id === eid; })[0];
      var st = {
        payer: e0 ? e0.payer : g.members[0].id,
        part: e0 ? Object.keys(e0.shares || {}) : g.members.map(function (m) { return m.id; }),
        mode: e0 && e0.mode && e0.mode !== 'eq' ? 'uneq' : 'eq',
        w: e0 && e0.weights ? Object.assign({}, e0.weights) : {}
      };
      var sh = hkDongSheet(e0 ? 'ویرایش خرج' : 'خرج جدید'), bx = sh.bx;
      var ds = document.createElement('input'); hkDongTextInput(ds, 'شرح (مثلاً شام)'); ds.value = e0 ? (e0.desc || '') : ''; ds.maxLength = 40;
      var am = document.createElement('input'); am.type = 'text'; am.className = 'hk-dg-in hk-dg-amt'; am.placeholder = 'مبلغ (تومان)'; hkDongMoneyInput(am);
      am.value = e0 ? formatNum(e0.amount) : '';
      var h1 = document.createElement('div'); h1.className = 'hk-dg-h'; h1.textContent = 'چه کسی پرداخت کرد؟';
      var payW = document.createElement('div'); payW.className = 'hk-dg-chips';
      var h2 = document.createElement('div'); h2.className = 'hk-dg-h'; h2.textContent = 'بین چه کسانی؟';
      var partW = document.createElement('div'); partW.className = 'hk-dg-chips';
      var seg = document.createElement('div'); seg.className = 'hk-re-seg hk-dg-seg';
      seg.innerHTML = '<button type="button" class="hk-re-segb" data-v="eq">مساوی</button><button type="button" class="hk-re-segb" data-v="uneq">نامساوی</button>';
      var shW = document.createElement('div'); shW.className = 'hk-dg-shares';
      var err = document.createElement('div'); err.className = 'sp-pick-err';
      var acts = document.createElement('div'); acts.className = 'hk-rax-acts hk-dg-acts';
      /* ۱.۳.۸۹: «انصراف» برداشته شد (برگشت گوشی یا بیرون باکس) */
      acts.innerHTML = '<button type="button" class="modal-btn yes hk-dg-ok">ثبت</button>' + (e0 ? '<button type="button" class="modal-btn hk-dg-edel">حذف</button>' : '');
      [ds, am, h1, payW, h2, partW, seg, shW, err, acts].forEach(function (el) { bx.appendChild(el); });
      var amount = function () { return parseAmount(am.value) || 0; };
      var drawShares = function () {
        shW.innerHTML = '';
        var ids = g.members.map(function (m) { return m.id; }).filter(function (id) { return st.part.indexOf(id) >= 0; });
        if (st.mode === 'eq') {
          var a = amount();
          if (a && ids.length) {
            var sp = hkDongSplitEq(a, ids), vals = ids.map(function (id) { return sp[id]; });
            var same = vals.every(function (v) { return v === vals[0]; });
            shW.innerHTML = '<div class="hk-dg-note">سهم هر نفر: ' + (same ? hkDongAmt(vals[0]) : hkDongAmt(Math.min.apply(null, vals)) + ' تا ' + hkDongAmt(Math.max.apply(null, vals))) + ' تومان</div>';
          }
          return;
        }
        /* ۱.۳.۸۸: نامساوی: تعداد نفرِ هر عضو (پیش‌فرض ۱)، سهم هر کدام همان‌جا
           ۱.۳.۹۲: به شکل جدول: نام | تعداد (نفر) با «−» و «+» دو طرف (بی قاب، با جای لمس کافی) | مبلغ؛ ردیف آخر جمع */
        var tb = document.createElement('table'); tb.className = 'hk-dg-wt';
        tb.innerHTML = '<thead><tr><th class="hk-dg-wt-n">نام</th><th>تعداد (نفر)</th><th class="hk-dg-wt-a">مبلغ</th></tr></thead>';
        var tbody = document.createElement('tbody'); tb.appendChild(tbody);
        ids.forEach(function (id) {
          var r = document.createElement('tr'); r.className = 'hk-dg-shr';
          var tdN = document.createElement('td'); tdN.className = 'hk-dg-wt-n'; tdN.textContent = hkDongName(g, id);
          /* ۱.۳.۸۹: کمترین ۱ (همه ۱ = مثل مساوی) */
          var i = document.createElement('input'); i.type = 'text'; i.className = 'hk-dg-in hk-dg-wn'; i.inputMode = 'numeric'; i.setAttribute('inputmode', 'numeric'); i.setAttribute('enterkeyhint', 'done');
          var cur = function () { return Math.max(1, st.w[id] == null ? 1 : st.w[id]); };
          var setW = function (n) { st.w[id] = Math.max(1, Math.min(99, n)); i.value = toPersianDigits(String(st.w[id])); drawWv(); };
          i.value = toPersianDigits(String(cur()));
          var plus = document.createElement('button'); plus.type = 'button'; plus.className = 'hk-dg-wb hk-dg-wplus'; plus.textContent = '+'; plus.setAttribute('aria-label', 'یک نفر بیشتر');
          var minus = document.createElement('button'); minus.type = 'button'; minus.className = 'hk-dg-wb hk-dg-wminus'; minus.textContent = '−'; minus.setAttribute('aria-label', 'یک نفر کمتر');
          /* ۱.۳.۹۵: یک ضربه = یکی؛ نگه‌داشتن = بعد از کمی مکث، خودکار و با سرعت آرام زیاد/کم می‌شود */
          [[plus, 1], [minus, -1]].forEach(function (pb) {
            var btn = pb[0], d = pb[1], t1 = 0, t2 = 0, fromPtr = false;
            var stop = function () { clearTimeout(t1); clearInterval(t2); t1 = t2 = 0; };
            btn.addEventListener('pointerdown', function (e) {
              if (e.button != null && e.button !== 0) return;
              e.preventDefault(); fromPtr = true; stop(); setW(cur() + d);
              t1 = setTimeout(function () { t2 = setInterval(function () { var b0 = cur(); setW(b0 + d); if (cur() === b0) stop(); }, 190); }, 420);
            });
            ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { btn.addEventListener(ev, stop); });
            btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
            btn.onclick = function () { if (fromPtr) { fromPtr = false; return; } setW(cur() + d); };
          });
          i.addEventListener('input', function () { var n = parseInt(toEnglishDigits(i.value).replace(/[^0-9]/g, ''), 10); if (isNaN(n)) { i.value = ''; return; } st.w[id] = Math.max(1, Math.min(n, 99)); i.value = toPersianDigits(String(st.w[id])); drawWv(); });
          i.addEventListener('blur', function () { if (!i.value) setW(cur()); });
          i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { i.blur(); } catch (eB) {} } });
          var tdW = document.createElement('td'); var wb = document.createElement('span'); wb.className = 'hk-dg-wbox'; wb.appendChild(plus); wb.appendChild(i); wb.appendChild(minus); tdW.appendChild(wb);
          var tdA = document.createElement('td'); tdA.className = 'hk-dg-wt-a'; var sv = document.createElement('b'); sv.className = 'hk-dg-wv'; tdA.appendChild(sv);
          r.appendChild(tdN); r.appendChild(tdW); r.appendChild(tdA); tbody.appendChild(r);
        });
        var tr = document.createElement('tr'); tr.className = 'hk-dg-sht';
        tr.innerHTML = '<td class="hk-dg-wt-n">جمع</td><td class="hk-dg-shtn"></td><td class="hk-dg-wt-a"><b class="hk-dg-shta"></b></td>';
        tbody.appendChild(tr);
        shW.appendChild(tb);
        drawWv();
      };
      var wOf = function (ids) { var o = {}; ids.forEach(function (id) { o[id] = Math.max(1, st.w[id] == null ? 1 : st.w[id]); }); return o; };
      var drawWv = function () {
        var ids = g.members.map(function (m) { return m.id; }).filter(function (id) { return st.part.indexOf(id) >= 0; });
        var a0 = amount(), sp = a0 ? hkDongSplitW(a0, ids, wOf(ids)) : {};
        shW.querySelectorAll('.hk-dg-shr').forEach(function (r, k) { var b = r.querySelector('.hk-dg-wv'); if (b) b.textContent = a0 ? hkDongAmt(sp[ids[k]] || 0) : ''; });
        var wo = wOf(ids), tn = ids.reduce(function (t, id) { return t + wo[id]; }, 0);
        var n0 = shW.querySelector('.hk-dg-shtn'), a1 = shW.querySelector('.hk-dg-shta');
        if (n0) n0.textContent = toPersianDigits(String(tn)) + ' نفر';
        if (a1) a1.textContent = a0 ? hkDongAmt(a0) : '';
      };
      var drawChips = function () {
        payW.innerHTML = ''; partW.innerHTML = '';
        g.members.forEach(function (m) {
          var p = document.createElement('button'); p.type = 'button'; p.className = 'hk-dg-chip hk-dg-pick' + (st.payer === m.id ? ' on' : ''); p.textContent = m.name;
          p.onclick = function () { st.payer = m.id; drawChips(); };
          payW.appendChild(p);
          var q = document.createElement('button'); q.type = 'button'; q.className = 'hk-dg-chip hk-dg-pick' + (st.part.indexOf(m.id) >= 0 ? ' on' : ''); q.textContent = m.name;
          q.onclick = function () { var k = st.part.indexOf(m.id); if (k >= 0) st.part.splice(k, 1); else st.part.push(m.id); drawChips(); drawShares(); };
          partW.appendChild(q);
        });
        seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.mode); });
      };
      seg.querySelectorAll('button').forEach(function (b) { b.onclick = function () { st.mode = b.dataset.v; drawChips(); drawShares(); }; });
      am.addEventListener('input', function () { if (st.mode === 'eq') drawShares(); else drawWv(); });
      drawChips(); drawShares();
      /* انصراف: برگشت گوشی یا بیرون باکس */
      if (e0) acts.querySelector('.hk-dg-edel').onclick = function () {
        askConfirm('خرج «' + (e0.desc || 'خرج') + '» حذف شود؟', function () {
          var D2 = hkDongLoad(), g2 = D2.groups.filter(function (x) { return x.id === gid; })[0]; if (!g2) return;
          g2.expenses = g2.expenses.filter(function (x) { return x.id !== eid; });
          hkDongSave(D2); sh.ov.remove(); hkDongRender();
        });
      };
      acts.querySelector('.hk-dg-ok').onclick = function () {
        var a = amount();
        if (!(a > 0)) { err.textContent = 'مبلغ را بنویسید'; return; }
        var ids = g.members.map(function (m) { return m.id; }).filter(function (id) { return st.part.indexOf(id) >= 0; });
        if (!ids.length) { err.textContent = 'دست‌کم یک نفر را برای تقسیم انتخاب کنید'; return; }
        var shares;
        if (st.mode === 'eq') shares = hkDongSplitEq(a, ids);
        else {
          var wts = wOf(ids);
          if (!ids.some(function (id) { return wts[id] > 0; })) { err.textContent = 'تعداد نفر را بنویسید'; return; }
          shares = hkDongSplitW(a, ids, wts);
        }
        var D2 = hkDongLoad(), g2 = D2.groups.filter(function (x) { return x.id === gid; })[0]; if (!g2) return;
        var td = hkDongToday();
        var rec = { id: e0 ? e0.id : hkDongId('e'), desc: String(ds.value || '').trim(), amount: a, payer: st.payer, shares: shares, mode: st.mode === 'eq' ? 'eq' : 'w', weights: st.mode === 'eq' ? undefined : wOf(ids), y: e0 ? e0.y : td.y, m: e0 ? e0.m : td.m, d: e0 ? e0.d : td.d, at: e0 ? e0.at : Date.now() };
        if (e0) g2.expenses = g2.expenses.map(function (x) { return x.id === eid ? rec : x; }); else g2.expenses.push(rec);
        hkDongSave(D2); sh.ov.remove(); hkDongRender();
      };
    }
    /* پشتیبان: کامل یا با تیک «دنگ» */
    function hkDongExport() { var D = hkDongLoad(); return D.groups.length ? D : null; }
    function hkDongRestore(src, mode) {
      if (!src || typeof src !== 'object' || !Array.isArray(src.groups)) return;
      if (mode === 'replace') { hkDongSave({ groups: src.groups }); return; }
      var cur = hkDongLoad(), ids = {};
      cur.groups.forEach(function (g) { ids[g.id] = 1; });
      src.groups.forEach(function (g) { if (g && g.id && !ids[g.id]) cur.groups.push(g); });
      hkDongSave(cur);
    }
    try { Object.assign(window, { openDongModal: openDongModal, closeDongModal: closeDongModal, hkDongTransfers: hkDongTransfers, hkDongBalances: hkDongBalances, hkDongSplitEq: hkDongSplitEq, hkDongShareText: hkDongShareText, hkDongLoad: hkDongLoad, hkDongSave: hkDongSave, hkDongExport: hkDongExport, hkDongRestore: hkDongRestore }); } catch (eDg) {}
    /* ۱.۳.۹۳: باکس هوشمند پیش از بارگذاری این بخش ساخته می‌شود؛ یک بار دوباره ساخته شود تا اسلاید دُنگ (و پس‌انداز) از همان باز شدن نرم‌افزار باشد */
    setTimeout(function () { try { renderHomeCards(); } catch (eRh) {} }, 0);
