    /* ===== ۱.۴.۲۴: دستیار هوشمند — اتصال مدل زبانی (Model Adapter) =====
       هر مدل فقط یک کار دارد: متن کاربر را به فرمان ساختاریافته تبدیل کند.
       مدل هیچ دسترسی مستقیم به داده، DOM یا localStorage ندارد؛ فرمان فقط از راه hkAsstExec (ابزار ثبت‌شده) اجرا می‌شود.
       نسخهٔ فعلی: Parser قاعده‌ای (hkAsstParse). مدل محلی در آینده همین رابط را پیاده‌سازی می‌کند. */
    var HK_ASST_ADAPTERS = {
      'rules': {
        name: 'قاعده‌ای',
        parse: function (text) { return hkAsstParse(text); }
      },
      'local': {
        name: 'مدل محلی',
        async: true,
        ready: function () { return !!HK_ASST_LOCAL.runner; },
        parseAsync: function (text) {
          return Promise.resolve(HK_ASST_LOCAL.runner(hkAsstLocalPrompt(text))).then(function (out) {
            var o = hkAsstLocalParse(out);
            if (!o) throw new Error('خروجی مدل نامعتبر بود');
            if (o.ask) return { ask: String(o.ask) };
            if (!o.tool) throw new Error('مدل ابزاری انتخاب نکرد');
            return { tool: o.tool, args: o.args || {}, explain: '', corrections: [] };
          });
        }
      }
    };
    /* مدل محلی: یک «اجراکنندهٔ» قابل‌تعویض دارد (runner). اجراکنندهٔ واقعی (مثلاً یک مدل GGUF روی گوشی) با
       hkAsstLocalAttach تعریف می‌شود؛ تا آن زمان ready() نادرست است و پیام‌ها با قاعده‌ای پاسخ داده می‌شوند. */
    var HK_ASST_LOCAL = { runner: null, label: '' };
    function hkAsstLocalAttach(runner, label) {
      HK_ASST_LOCAL.runner = typeof runner === 'function' ? runner : null;
      HK_ASST_LOCAL.label = String(label || '');
    }
    /* فهرست ابزارها و ورودی‌هایشان برای مدل؛ فقط همین‌ها مجازند */
    function hkAsstLocalToolList() {
      return Object.keys(HK_ASST_TOOLS).filter(function (n) { return HK_ASST_TOOLS[n].readOnly; }).map(function (n) {
        return '- ' + n + '(' + HK_ASST_TOOLS[n].args.join(', ') + ')';
      }).join('\n');
    }
    /* ۱.۴.۳۶: پرامپت کوتاه و مثال‌دار (مدل کوچک با مثال خوب یاد می‌گیرد، نه با فهرست بلند)؛ بخش ثابت اول و سؤال آخر است
       تا موتور بخش ثابت را یک بار پردازش کند و برای سؤال‌های بعدی نگه دارد (cache_prompt). هیچ دادهٔ کاربر در پرامپت نیست. */
    var HK_ASST_TOOL_HINT = {
      'transactions.aggregate': 'جمع و تعداد و میانگین', 'transactions.search': 'پیدا کردن تراکنش', 'transactions.group': 'گروه‌بندی',
      'reports.compare': 'مقایسهٔ دو ماه', 'projects.list': 'فهرست تنخواه‌ها', 'projects.summary': 'خلاصهٔ یک تنخواه',
      'categories.summary': 'دسته‌ها', 'accounts.list': 'حساب‌ها', 'months.summary': 'ماه‌های ثبت‌شده'
    };
    function hkAsstLocalReadOnlyTools() {
      /* ابزارهای تحلیلی (insights.*) را قاعده‌ها صدا می‌زنند؛ مدل کوچک فقط ابزارهای دادهٔ ساده را می‌بیند (پرامپت کوتاه می‌ماند) */
      return Object.keys(HK_ASST_TOOLS).filter(function (n) { return HK_ASST_TOOLS[n].readOnly && n.indexOf('insights.') !== 0; });
    }
    function hkAsstLocalPrompt(question) {
      return 'تو دستیار حساب‌کتاب هستی. سؤال کاربر را به یک فرمان JSON تبدیل کن. فقط JSON بنویس.\n' +
        'ابزارها: ' + hkAsstLocalReadOnlyTools().map(function (n) { return n + (HK_ASST_TOOL_HINT[n] ? ' (' + HK_ASST_TOOL_HINT[n] + ')' : ''); }).join('، ') + '.\n' +
        'کلیدها: tab = expense یا income، month = ۱ تا ۱۲، year = سال شمسی، text = کلمهٔ جست‌وجو، cats = دسته‌ها، amountMin و amountMax = مبلغ به تومان.\n' +
        'اگر سؤال دربارهٔ حساب‌کتاب نیست یا نفهمیدی: {"ask":"پاسخ یا پرسش کوتاه"}\n' +
        'سؤال: جمع هزینه‌های آبان چقدر شد؟\n{"tool":"transactions.aggregate","args":{"tab":"expense","month":8}}\n' +
        'سؤال: تراکنش‌های بیمه شخص ثالث را پیدا کن\n{"tool":"transactions.search","args":{"text":"بیمه شخص ثالث"}}\n' +
        'سؤال: سلام خوبی؟\n{"ask":"سلام! درباره تراکنش‌ها و مبلغ‌ها بپرس."}\n' +
        'سؤال: ' + question + '\n';
    }
    /* قالب خروجی برای موتور (json_schema): خروجی همیشه JSON معتبر است و نام ابزار فقط از ابزارهای خواندنی؛ مدل کوچک دیگر نمی‌تواند خراب بنویسد */
    function hkAsstLocalSchema() {
      return {
        type: 'object',
        properties: {
          tool: { type: 'string', enum: hkAsstLocalReadOnlyTools() },
          args: {
            type: 'object',
            properties: {
              text: { type: 'string' }, tab: { type: 'string', enum: ['expense', 'income'] }, month: { type: 'integer' }, year: { type: 'integer' },
              cats: { type: 'array', items: { type: 'string' } }, amountMin: { type: 'integer' }, amountMax: { type: 'integer' }, limit: { type: 'integer' }
            }
          },
          ask: { type: 'string' }
        }
      };
    }
    /* از خروجی مدل فقط اولین شیء JSON را می‌خواند؛ هر چیز دیگر نامعتبر است */
    function hkAsstLocalParse(out) {
      var m = /\{[\s\S]*\}/.exec(String(out || ''));
      if (!m) return null;
      try { var o = JSON.parse(m[0]); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
    }
    /* مدل Qwen2.5-0.5B-Instruct (کوانتیزهٔ Q4_K_M، حدود ۴۹۱ مگابایت) از مخزن رسمی Qwen روی Hugging Face.
       دانلود فقط با تأیید کاربر انجام می‌شود. (مدل‌های ۱٫۵B و ۳B در این نسخه استفاده نشدند.) */
    var HK_ASST_MODEL = {
      key: 'hk_asst_model_qwen25_05b_q4km',
      name: 'Qwen2.5-0.5B-Instruct (Q4_K_M)',
      url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
      approxGB: 0.5
    };
    /* موتور اجرا: wllama (MIT) از کنار برنامه؛ مدل از IndexedDB خوانده می‌شود. اگر نصب نباشد یا بارگذاری خطا بدهد، تفسیرگر قاعده‌ای می‌ماند. */
    var HK_ASST_ENGINE = { loading: null, ok: false, error: '' };
    /* متن وضعیت موتور برای نمایش زیر عنوان دستیار؛ اگر بارگذاری خطا داده باشد، علتش هم نشان داده می‌شود */
    /* ----- ثبت مرحلهٔ بارگذاری روی دستگاه (۱.۴.۳۳) -----
       اگر اندروید وسط بارگذاری برنامه را ببندد (کمبود حافظه)، هیچ خطایی ثبت نمی‌شود. پس هر مرحله پیش از اجرا در localStorage
       نوشته می‌شود؛ پایان درست یا خطای گرفته‌شده «تمام‌شده» علامت می‌خورد. «تمام‌نشده» یعنی همان مرحله برنامه را بسته است. */
    var HK_ASST_BOOT_KEY = 'hkAsstBoot';
    function hkAsstBootWrite(stage, done) {
      var prev = hkAsstBootRead() || {};
      try { localStorage.setItem(HK_ASST_BOOT_KEY, JSON.stringify({ stage: stage || '', done: done ? 1 : 0, at: Date.now(), note: done ? '' : (prev.note || ''), env: prev.env || '', prof: prev.prof })); } catch (eB) {}
    }
    /* آخرین خط گزارش خودِ موتور (برای وقتی که برنامه وسط کار بسته می‌شود) */
    function hkAsstBootNote(line) {
      var b = hkAsstBootRead(); if (!b || b.done) return;
      b.note = String(line || '').replace(/\s+/g, ' ').slice(0, 110);
      try { localStorage.setItem(HK_ASST_BOOT_KEY, JSON.stringify(b)); } catch (eN) {}
    }
    /* وضعیت مرورگر داخل برنامه: نسخهٔ WebView، پشتیبانی از JSPI و SIMD، رم و هستهٔ پردازنده */
    function hkAsstEnvInfo() {
      var parts = [];
      try { var m = /Chrome\/(\d+)/.exec(navigator.userAgent || ''); parts.push('WebView ' + (m ? m[1] : '؟')); } catch (e1) {}
      try { parts.push('JSPI ' + (typeof WebAssembly !== 'undefined' && WebAssembly.Suspending ? 'بله' : 'خیر')); } catch (e2) {}
      try { if (navigator.deviceMemory) parts.push('رم ' + toPersianDigits(String(navigator.deviceMemory))); } catch (e3) {}
      try { if (navigator.hardwareConcurrency) parts.push('هستهٔ ' + toPersianDigits(String(navigator.hardwareConcurrency))); } catch (e4) {}
      try { parts.push(window.isSecureContext ? 'امن' : 'ناامن'); } catch (e5) {}
      return parts.join('، ');
    }
    function hkAsstBootRead() {
      try { var v = JSON.parse(localStorage.getItem(HK_ASST_BOOT_KEY) || 'null'); return v && typeof v === 'object' ? v : null; } catch (eR) { return null; }
    }
    function hkAsstBootClear() { try { localStorage.removeItem(HK_ASST_BOOT_KEY); } catch (eC) {} }
    function hkAsstBootInterrupted() { var b = hkAsstBootRead(); return !!(b && !b.done); }
    /* ----- تنظیم‌های بارگذاری، از پیش‌فرض تا ملایم‌ترین (۱.۴.۳۵) -----
       موتور در حالت پیش‌فرض اگر مرورگر WebGPU داشته باشد وزن‌های مدل را روی GPU گوشی می‌گذارد؛ روی گوشی‌ها این کل برنامه را می‌بندد.
       پس پیش‌فرض فقط CPU است (n_gpu_layers: 0). اگر باز هم برنامه وسط بارگذاری بسته شد، لمس بعدیِ کاربر سراغ تنظیم ملایم‌تر می‌رود. */
    var HK_ASST_PROFILES = [
      { n_ctx: 1024, n_threads: 1, n_batch: 128, n_ubatch: 128, n_parallel: 1, n_gpu_layers: 0, token_embd_on_gpu: false },
      { n_ctx: 1024, n_threads: 1, n_batch: 128, n_ubatch: 128, n_parallel: 1, n_gpu_layers: 0, token_embd_on_gpu: false, warmup: false, jinja: false },
      { n_ctx: 1024, n_threads: 1, n_batch: 64, n_ubatch: 64, n_parallel: 1, n_gpu_layers: 0, token_embd_on_gpu: false, warmup: false, jinja: false, no_kv_offload: true, offload_kqv: false }
    ];
    var HK_ASST_GOOD_KEY = 'hkAsstGoodProf';
    /* ثبتِ قدیمی (بی «prof») یعنی با هیچ‌کدام از این تنظیم‌ها قطع نشده؛ شمارش از اولین تنظیم شروع می‌شود */
    function hkAsstBootProf(b) { return b && typeof b.prof === 'number' ? b.prof : -1; }
    function hkAsstProfileFor() {
      var last = HK_ASST_PROFILES.length - 1, b = hkAsstBootRead();
      if (b && !b.done) return Math.max(0, Math.min(hkAsstBootProf(b) + 1, last));
      try { var g = parseInt(localStorage.getItem(HK_ASST_GOOD_KEY), 10); if (g >= 0 && g <= last) return g; } catch (eG) {}
      return 0;
    }
    function hkAsstBootCanRetry() { var b = hkAsstBootRead(); return !!(b && !b.done) && hkAsstBootProf(b) < HK_ASST_PROFILES.length - 1; }
    function hkAsstEngineStatus() {
      if (HK_ASST_ENGINE.ok && HK_ASST_LOCAL.runner) return 'مدل محلی';
      if (HK_ASST_ENGINE.loading) return 'قاعده‌ای (مدل در حال بارگذاری…)';
      var bi = hkAsstBootRead();
      if (bi && !bi.done && !HK_ASST_ENGINE.error) {
        var pf = hkAsstBootProf(bi), tail = (bi.note ? ' | آخرین گزارش موتور: ' + bi.note : '') + (bi.env ? ' | ' + bi.env : '');
        var head = 'بارگذاری قبلی مدل' + (pf >= 0 ? ' (تنظیم ' + toPersianDigits(String(pf + 1)) + ' از ' + toPersianDigits(String(HK_ASST_PROFILES.length)) + ')' : '') + ' در مرحلهٔ «' + (bi.stage || '?') + '» ناگهان قطع شد';
        return 'قاعده‌ای (' + head + tail + (pf < HK_ASST_PROFILES.length - 1 ? '؛ برای تلاش با تنظیم ملایم‌تر همین‌جا را لمس کن)' : '؛ همهٔ تنظیم‌ها امتحان شد و دستیار قاعده‌ای کار می‌کند)');
      }
      if (HK_ASST_ENGINE.error) return 'قاعده‌ای (خطا در مرحلهٔ «' + (HK_ASST_ENGINE.stage || '?') + '»: ' + HK_ASST_ENGINE.error + (HK_ASST_ENGINE.probe ? ' | ' + HK_ASST_ENGINE.probe : '') + ')';
      return 'قاعده‌ای (مدل محلی نصب نیست)';
    }
    /* ----- ذخیرهٔ مدل روی دیسک (OPFS) -----
       دانلود مستقیم روی دیسک نوشته می‌شود تا کل فایل هیچ‌وقت در حافظهٔ گوشی جمع نشود (علت قبلی خطای abort).
       مدل قبلی که در IndexedDB بود، یک بار با استریم به OPFS منتقل می‌شود و دوباره دانلود نمی‌شود. */
    function hkAsstFileName() { return 'hk_asst_model.gguf'; }
    function hkAsstOpfs() {
      if (!navigator.storage || !navigator.storage.getDirectory) return Promise.reject(new Error('فضای ذخیرهٔ فایل در این گوشی در دسترس نیست'));
      return navigator.storage.getDirectory();
    }
    function hkAsstModelOpfsFile() {
      return hkAsstOpfs().then(function (dir) { return dir.getFileHandle(hkAsstFileName()); })
        .then(function (fh) { return fh.getFile(); }, function () { return null; });
    }
    function hkAsstMigrateFromIdb() {
      return HKStore.get(HK_ASST_MODEL.key).then(function (blob) {
        if (!blob || !blob.stream) return null;
        return hkAsstOpfs().then(function (dir) { return dir.getFileHandle(hkAsstFileName(), { create: true }); })
          .then(function (fh) { return fh.createWritable().then(function (w) { return blob.stream().pipeTo(w); }); })
          .then(function () { return HKStore.del(HK_ASST_MODEL.key); })
          .then(function () { return hkAsstModelOpfsFile(); });
      });
    }
    /* آیا مدل آماده است؟ (فایل روی دیسک، یا نشانهٔ ذخیرهٔ قبلی که هنوز منتقل نشده) */
    function hkAsstModelStatus() {
      return hkAsstModelOpfsFile().then(function (f) { return !!f && f.size > 0; }).then(function (ok) {
        if (ok) return true;
        return HKStore.get(HK_ASST_MODEL.key + '_meta').then(function (m) { return !!m; }, function () { return false; });
      }, function () { return false; });
    }
    /* مدل نصب‌شده (فایل روی دیسک + نام از نشانه): برای فهرست و حذف */
    function hkAsstInstalled() {
      return hkAsstModelOpfsFile().then(function (f) {
        if (!f || f.size <= 0) return null;
        return HKStore.get(HK_ASST_MODEL.key + '_meta').then(function (m) {
          if (m && m.name) return { name: m.name, size: f.size };
          return HKStore.get('hk_asst_model_qwen25_15b_q4km_meta').then(function (old) {
            return { name: (old && old.name) || 'مدل ذخیره‌شده', size: f.size };
          });
        }).catch(function () { return { name: 'مدل ذخیره‌شده', size: f.size }; });
      }, function () { return null; });
    }
    /* حذف کامل یک مدل: فایل روی دیسک، نشانه‌ها، و هر بقایای IndexedDB؛ موتور هم از حافظه خارج می‌شود */
    function hkAsstModelDelete() {
      var dir = null;
      return hkAsstOpfs().then(function (d) { dir = d; return dir.removeEntry(hkAsstFileName()); }).catch(function () {})
        .then(function () { return HKStore.del(HK_ASST_MODEL.key + '_meta'); }).catch(function () {})
        .then(function () { return HKStore.del('hk_asst_model_qwen25_15b_q4km_meta'); }).catch(function () {})
        .then(function () { return HKStore.del('hk_asst_model_qwen25_15b_q4km'); }).catch(function () {})
        .then(function () { return HKStore.del(HK_ASST_MODEL.key); }).catch(function () {})
        .then(function () {
          HK_ASST_ENGINE.ok = false; HK_ASST_ENGINE.loading = null; HK_ASST_ENGINE.error = '';
          hkAsstBootClear();
          hkAsstLocalAttach(null, '');
        });
    }
    /* دانلود با گزارش پیشرفت؛ هر تکه همان لحظه روی دیسک نوشته می‌شود */
    function hkAsstModelDownload(onProgress) {
      return fetch(HK_ASST_MODEL.url).then(function (res) {
        if (!res.ok) throw new Error('پاسخ سرور: ' + res.status);
        var total = Number(res.headers.get('content-length')) || 0;
        return hkAsstOpfs().then(function (dir) { return dir.getFileHandle(hkAsstFileName(), { create: true }); }).then(function (fh) {
          return fh.createWritable().then(function (w) {
            var got = 0, reader = res.body.getReader();
            function pump() {
              return reader.read().then(function (r) {
                if (r.done) return w.close();
                got += r.value.length;
                return w.write(r.value).then(function () {
                  if (onProgress) { try { onProgress(total ? got / total : 0, got); } catch (eP) {} }
                  return pump();
                });
              });
            }
            return pump().catch(function (err) { try { w.abort(); } catch (eA) {} throw err; });
          });
        });
      }).then(function () { return hkAsstModelOpfsFile(); }).then(function (f) {
        if (!f || f.size === 0) throw new Error('فایل ذخیره نشد');
        return HKStore.put(HK_ASST_MODEL.key + '_meta', { size: f.size, at: Date.now(), name: HK_ASST_MODEL.name }).then(function () { return f.size; });
      });
    }
    /* بارگذاری موتور از فایل روی دیسک. حافظهٔ اوج کم‌تر: n_ctx کوچک (فرمان JSON کوتاه است) و یک نخ */
    /* ----- تشخیص مرحله‌به‌مرحلهٔ بارگذاری -----
       هر مرحله پیش از اجرا در HK_ASST_ENGINE.stage ثبت می‌شود تا اگر خطا شد، همان مرحله زیر عنوان دستیار دیده شود. */
    function hkAsstStep(name) { HK_ASST_ENGINE.stage = name; hkAsstBootWrite(name, false); }
    /* بررسی فایل موتور و امکان Worker؛ نتیجه در HK_ASST_ENGINE.probe ثبت می‌شود (خطا نمی‌اندازد) */
    function hkAsstProbe() {
      var parts = [];
      return fetch('./llm/wllama.wasm').then(function (r) {
        var type = r.headers.get('content-type') || '-';
        if (!r.ok) throw new Error('wasm HTTP ' + r.status);
        return r.arrayBuffer().then(function (buf) { parts.push('wasm ' + buf.byteLength + ' ' + type); });
      }).catch(function (e) { parts.push('wasm: ' + (e && e.message || 'خطا')); }).then(function () {
        return new Promise(function (resolve) {
          var done = false, wk = null, timer = setTimeout(function () { if (!done) { done = true; parts.push('worker: مهلت'); resolve(); } }, 2500);
          try {
            var url = URL.createObjectURL(new Blob(['self.onmessage=function(){self.postMessage(1)}'], { type: 'text/javascript' }));
            wk = new Worker(url);
            wk.onmessage = function () { if (!done) { done = true; clearTimeout(timer); parts.push('worker ok'); resolve(); } };
            wk.onerror = function (ev) { if (!done) { done = true; clearTimeout(timer); parts.push('worker: ' + ((ev && ev.message) || 'خطا')); resolve(); } };
            wk.postMessage(1);
          } catch (eW) { if (!done) { done = true; clearTimeout(timer); parts.push('worker: ' + (eW && eW.message || 'ساخته نشد')); resolve(); } }
        });
      }).then(function () { HK_ASST_ENGINE.probe = parts.join(' | '); });
    }
    function hkAsstLocalLoad() {
      if (HK_ASST_ENGINE.loading) return HK_ASST_ENGINE.loading;
      HK_ASST_ENGINE.error = ''; HK_ASST_ENGINE.probe = ''; hkAsstStep('خواندن فایل مدل');
      var prof = hkAsstProfileFor();
      try { var bw = hkAsstBootRead() || {}; bw.env = hkAsstEnvInfo(); bw.note = ''; bw.prof = prof; localStorage.setItem(HK_ASST_BOOT_KEY, JSON.stringify(bw)); } catch (eE) {}
      HK_ASST_ENGINE.loading = hkAsstModelOpfsFile().then(function (f) { return f || hkAsstMigrateFromIdb(); }).then(function (file) {
        if (!file) throw new Error('مدل هنوز دانلود نشده است');
        hkAsstStep('بررسی فایل موتور و Worker');
        return hkAsstProbe().then(function () {
          hkAsstStep('بارگذاری ماژول موتور');
          return import('./llm/wllama.js');
        }).then(function (mod) {
          hkAsstStep('ساخت موتور');
          var lg = function () { try { hkAsstBootNote(Array.prototype.join.call(arguments, ' ')); } catch (eL) {} };
          var w = new mod.Wllama({ 'default': './llm/wllama.wasm', 'single-thread/wllama.wasm': './llm/wllama.wasm' }, { logger: { debug: lg, log: lg, warn: lg, error: lg } });
          hkAsstStep('بارگذاری مدل در موتور');
          return w.loadModel([file], HK_ASST_PROFILES[prof]).then(function () {
            hkAsstLocalAttach(function (prompt) {
              return w.createCompletion({ prompt: prompt, max_tokens: 120, temperature: 0.1, json_schema: hkAsstLocalSchema(), cache_prompt: true })
                .then(function (r) { return String((r && r.choices && r.choices[0] && r.choices[0].text) || ''); });
            }, HK_ASST_MODEL.name);
            HK_ASST_ENGINE.ok = true;
            hkAsstBootWrite(HK_ASST_ENGINE.stage, true);
            try { localStorage.setItem(HK_ASST_GOOD_KEY, String(prof)); } catch (eGd) {}
          });
        });
      });
      HK_ASST_ENGINE.loading.then(null, function (e) { HK_ASST_ENGINE.error = String(e && e.message || e || 'خطا').slice(0, 160); hkAsstBootWrite(HK_ASST_ENGINE.stage, true); });
      HK_ASST_ENGINE.loading.catch(function () { HK_ASST_ENGINE.loading = null; });
      return HK_ASST_ENGINE.loading;
    }

    var HK_ASST_ACTIVE = 'rules';
    /* خروجی adapter را اعتبارسنجی می‌کند؛ فرمان ناشناس یا ناقص اجرا نمی‌شود */
    function hkAsstValidateCommand(cmd) {
      if (!cmd || typeof cmd !== 'object') return { ask: 'متوجه نشدم.' };
      if (cmd.ask) return { ask: String(cmd.ask), suggestions: Array.isArray(cmd.suggestions) ? cmd.suggestions.slice(0, 5) : [], final: !!cmd.final, chipRaw: !!cmd.chipRaw, decision: cmd.decision || '' };
      if (!cmd.tool || !Object.prototype.hasOwnProperty.call(HK_ASST_TOOLS, cmd.tool)) return { ask: 'این کار را هنوز نمی‌توانم انجام دهم.', suggestions: [] };
      return { tool: cmd.tool, args: cmd.args || {}, explain: cmd.explain || '', corrections: cmd.corrections || [], understood: cmd.understood || '', followUps: Array.isArray(cmd.followUps) ? cmd.followUps.slice(0, 4) : [], intent: cmd.intent || '', yearExplicit: !!cmd.yearExplicit, memory: !!cmd.memory, chipRaw: !!cmd.chipRaw, catAmb: cmd.catAmb || null };
    }
    function hkAsstAdapter() { return HK_ASST_ADAPTERS[HK_ASST_ACTIVE] || HK_ASST_ADAPTERS.rules; }
