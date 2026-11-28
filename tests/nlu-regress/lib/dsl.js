'use strict';
/* میان‌بُرهای نوشتن Request مورد انتظار (فقط برای خوانایی پرونده‌های آزمون) */
const E = (type, v) => ({ type, v });
const term = (v) => E('row_term', v), cat = (v) => E('category', v), proj = (v) => E('project', v), person = (v) => E('person', v), acct = (v) => E('account', v);
const Q = (output, o) => Object.assign({ act: 'query', output }, o || {});
const sum = (tab, time, ents, o) => Q('number', Object.assign({ measure: 'sum', tab, time, ents: ents || [] }, o || {}));
const count = (tab, time, ents, o) => Q('number', Object.assign({ measure: 'count', tab, time, ents: ents || [] }, o || {}));
const avg = (tab, time, ents, o) => Q('number', Object.assign({ measure: 'avg', tab, time, ents: ents || [] }, o || {}));
const max = (tab, time, ents, o) => Q('number', Object.assign({ measure: 'max', tab, time, ents: ents || [] }, o || {}));
const min = (tab, time, ents, o) => Q('number', Object.assign({ measure: 'min', tab, time, ents: ents || [] }, o || {}));
const list = (tab, time, ents, o) => Q('list', Object.assign({ measure: 'list', tab, time, ents: ents || [] }, o || {}));
const chart = (tab, time, ents, o) => Q('chart', Object.assign({ tab, time, ents: ents || [] }, o || {}));
const ranking = (tab, time, ents, o) => Q('ranking', Object.assign({ measure: 'top_group', tab, time, ents: ents || [], group_by: 'category' }, o || {}));
const compare = (tab, a, b, ents, o) => Q('compare', Object.assign({ tab, time: 'cmp:' + a + '|' + b, ents: ents || [] }, o || {}));
const debt = (p) => Q('debt', { time: 'stock', ents: p ? [person(p)] : [] });
const balance = (p) => Q('balance', { time: 'stock', ents: [proj(p)] });
const projects = () => Q('projects', { time: 'stock' });
const advice = () => Q('advice', { time: 'open' });
const budget = () => Q('budget', { time: 'open' });
const row = (idx, of) => Q('row', { idx, of });
const chat = () => ({ act: 'chat' });
const meta = (kind) => ({ act: 'meta', meta: kind });   /* date | time | datetime | gregorian | weekday | help */
const refuse = () => ({ act: 'refuse' });
const ask = (why) => ({ act: 'ask', why: why || '' });
const M = (m) => 'm:1405/' + m;
const D = (m1, d1, m2, d2) => 'r:1405/' + m1 + '/' + d1 + '-1405/' + (m2 || m1) + '/' + (d2 || d1);
module.exports = { E, term, cat, proj, person, acct, Q, sum, count, avg, max, min, list, chart, ranking, compare, debt, balance, projects, advice, budget, row, chat, meta, refuse, ask, M, D };
