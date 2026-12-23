// concept-board.svg را با قالی تولیدشده (rug-pattern.mjs) بین نشانگرها می‌سازد؛ بخش‌های دیگر دستی ویرایش می‌شود.
import fs from 'node:fs'; import { rugGroup, RUG } from '../src/environment/rug-pattern.mjs';
const f = new URL('../docs/concept/concept-board.svg', import.meta.url);
let s = fs.readFileSync(f, 'utf8');
const rug = `<!--RUG-START-->\n    <g transform="translate(540,1740) scale(1.45,0.62) translate(${-RUG.w / 2},${-RUG.h / 2})">${rugGroup()}</g>\n    <!--RUG-END-->`;
if (s.includes('<!--RUG-START-->')) s = s.replace(/<!--RUG-START-->[\s\S]*?<!--RUG-END-->/, rug);
else { const a = s.indexOf('<!-- قالی'), b = s.indexOf('<!-- درخشش لپ‌تاپ -->'); s = s.slice(0, a) + rug + '\n    ' + s.slice(b); }
fs.writeFileSync(f, s); console.log('concept-board rug updated');
