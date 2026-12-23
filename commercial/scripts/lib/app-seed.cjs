// داده‌های ساختگی برای ضبط رابط واقعی اپ (نسخهٔ بازار). فقط در مرورگر آزمون اجرا می‌شود؛ هیچ دادهٔ واقعی‌ای در کار نیست.
exports.SEED = () => {
  try { hkRenameMainTitle('نام کاربر', 'سپهر'); } catch (e) {}
  const t = allPersonTitles()[0], inc = findSectionByTitle('income', t), exp = findSectionByTitle('expense', t); let n = 0;
  const A1 = 'ملی ۱۱۲۲', A2 = 'پاسارگاد ۳۴۵۶';
  const R = (d, s, a, acc, st) => Object.assign(emptyRow('expense'), { id: 'q' + (n++), day: String(d), desc: s, amount: a, status: st || 'paid', account: acc || A1 });
  inc.rows = [R(1, 'حقوق', 45000000, A1), R(12, 'فروش کتاب', 3200000, A2), R(20, 'پروژهٔ طراحی', 8000000, A2, 'unpaid')];
  exp.rows = [R(2, 'یه شونه تخم مرغ', 280000), R(3, 'بنزین', 900000, A2), R(4, 'تخم مرغ و شیر', 190000), R(5, 'قبض برق', 650000), R(7, 'اجارهٔ ماه', 12000000), R(8, 'پنیر، تخم مرغ و نمک', 240000, A2),
    R(9, 'پیتزا', 700000, A2), R(11, 'اینترنت', 480000), R(13, '۵ عدد تخم مرغ', 75000), R(14, 'کفش ورزشی', 3500000, A2), R(16, 'سوپرمارکت', 860000), R(18, 'آبمیوه و تخم مرغ', 160000), R(20, 'ناهار کاری', 420000, A2), R(22, 'دارو', 310000), R(24, 'سینما', 380000, A2), R(26, 'قبض گاز', 220000)];
  // قرض (دفتر قرض)
  periodData.ledger.sections = [
    { id: 'lq1', personA: 'سپهر', personB: 'رضا', collapsed: false, rows: [Object.assign(emptyLedgerRow(), { id: 'lr1', day: '3', desc: 'قرض برای خرید لپ‌تاپ', amount: 15000000, status: 'credit' }), Object.assign(emptyLedgerRow(), { id: 'lr2', day: '15', desc: 'بخشی را برگرداند', amount: 5000000, status: 'debt' })] },
    { id: 'lq2', personA: 'سپهر', personB: 'مریم', collapsed: false, rows: [Object.assign(emptyLedgerRow(), { id: 'lr3', day: '8', desc: 'پیش‌پرداخت سفر', amount: 4000000, status: 'debt' })] }];
  // تنخواه‌ها (موضوعات مالی)
  try { const FC = (id, nm) => ({ classification: 'third_party', accountType: 'project', subjectId: id, subjectName: nm, fundingSource: 'subject' });
    const L = loadFinancialSubjects(); L.length = 0; L.push({ id: 'sj1', name: 'بازسازی آشپزخانه', highlightColor: 'purple' }, { id: 'sj2', name: 'سفر شمال', highlightColor: 'blue' }, { id: 'sj3', name: 'کلاس زبان', highlightColor: 'orange' }); saveFinancialSubjects();
    inc.rows.push(Object.assign(R(4, 'دریافت از کارفرما', 30000000, A1), { financialContext: FC('sj1', 'بازسازی آشپزخانه') }), Object.assign(R(6, 'پیش‌پرداخت سفر', 9000000, A1), { financialContext: FC('sj2', 'سفر شمال') }));
    exp.rows.push(Object.assign(R(10, 'کاشی و سرامیک', 7500000, A1), { financialContext: FC('sj1', 'بازسازی آشپزخانه') }), Object.assign(R(15, 'کابینت', 11000000, A2), { financialContext: FC('sj1', 'بازسازی آشپزخانه') }), Object.assign(R(17, 'هتل', 4200000, A1), { financialContext: FC('sj2', 'سفر شمال') }), Object.assign(R(19, 'شهریهٔ ترم', 3000000, A1), { financialContext: FC('sj3', 'کلاس زبان') })); } catch (e) {}
  // دُنگ
  try { const D = hkDongLoad(); D.groups = [{ id: 'g1', name: 'سفر شمال', members: [{ id: 'm1', name: 'سپهر' }, { id: 'm2', name: 'رضا' }, { id: 'm3', name: 'مریم' }], expenses: [
    { id: 'e1', desc: 'ویلا', amount: 6000000, payer: 'm1', shares: { m1: 2000000, m2: 2000000, m3: 2000000 }, mode: 'eq', y: 1405, m: 3, d: 8, at: 1 },
    { id: 'e2', desc: 'شام', amount: 1500000, payer: 'm2', shares: { m1: 500000, m2: 500000, m3: 500000 }, mode: 'eq', y: 1405, m: 3, d: 9, at: 2 },
    { id: 'e3', desc: 'بنزین', amount: 900000, payer: 'm3', shares: { m1: 300000, m2: 300000, m3: 300000 }, mode: 'eq', y: 1405, m: 3, d: 10, at: 3 }], settles: [], at: 1 }]; hkDongSave(D); } catch (e) {}
  // پس‌انداز
  try { const sv = loadSavings(); sv.items = [{ id: 'sv1', asset: 'usd', label: '', unit: '', qty: 500, buy: 60000, y: 1405, m: 1, d: 10, note: '' }, { id: 'sv2', asset: 'eur', label: '', unit: '', qty: 200, buy: 65000, y: 1405, m: 2, d: 5, note: '' }]; saveSavings(); } catch (e) {}
  // یادآور
  try { loadUserReminders(); userReminders = [{ id: 'ur1', title: 'قسط بیمه', d: 25, m: 3, y: 1405, repeat: 'monthly', advanceDays: 2, note: '', lastNotified: '' }, { id: 'ur2', title: 'پرداخت اجاره', d: 31, m: 3, y: 1405, repeat: 'monthly', advanceDays: 3, note: '', lastNotified: '' }, { id: 'ur3', title: 'تولد مریم', d: 14, m: 4, y: 1405, repeat: 'yearly', advanceDays: 1, note: '', lastNotified: '' }]; saveUserReminders(); } catch (e) {}
  // درآمد ثابت
  try { recurringIncomes = [{ id: 'rc1', name: 'حقوق', amount: 45000000, deposit: 0, day: '1', account: A1, contractStart: { d: 1, m: 1, y: 1405 }, contractEnd: null, fromKey: 140501, genKey: 140502 }, { id: 'rc2', name: 'اجارهٔ واحد', amount: 12000000, deposit: 0, day: '5', account: A2, contractStart: { d: 5, m: 1, y: 1405 }, contractEnd: null, fromKey: 140501, genKey: 140502 }]; saveRecurring(); } catch (e) {}
  // حساب‌های بانکی با موجودی اولیه (برای «موجودی آنی»)
  try { selectedBankAccounts = [{ id: 'ba1', bank: 'ملی', label: A1, srcName: '', openingBalance: 5000000, createdAt: { y: 1405, m: 1, d: 1 } }, { id: 'ba2', bank: 'پاسارگاد', label: A2, srcName: '', openingBalance: 22000000, createdAt: { y: 1405, m: 1, d: 1 } }]; try { saveSelectedBankAccounts(); } catch (e2) { persistCurrent(); saveArchive(); } } catch (e) {}
  renderAll();
};
