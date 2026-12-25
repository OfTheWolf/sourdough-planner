import { DEFAULTS, EFFORT, TEMPS_SHOWN, pointage, appret, DENSITY, MIXINS, FLOURS, STARTER_DAYS, MIN, HOUR, suggestedWater, plan, volume, dur, nightSteps, avoidNight, isNight } from './planner.js';
import { picture, HELP, KIT } from './first.js';
const $ = id => document.getElementById(id), KEY = 'sourdough-v3';
let s = structuredClone(DEFAULTS), p, allOpen = false;
const open = new Set(); // step details the reader has opened
try {
  const now = JSON.parse(localStorage.getItem(KEY)), old = JSON.parse(localStorage.getItem('sourdough-v2'));
  if (now) Object.assign(s, now);
  else if (old) { // the recipe changed, so carry over only what still means the same; earlier visitors chose their own method
    for (const k of ['flour', 'loaves', 'have', 'room', 'flourT', 'cup', 'glass', 'unit', 'saltType']) if (old[k] != null) s[k] = old[k];
    Object.assign(s, { first: false, effort: 'medium', cold: true, vessel: 'pot' });
  }
} catch { /* fresh start */ }

const F = c => s.unit === 'F' ? c * 1.8 + 32 : c, fromUnit = v => s.unit === 'F' ? (v - 32) / 1.8 : v;
const T = c => `${s.unit === 'F' && c > 150 ? Math.round(F(c) / 5) * 5 : Math.round(F(c))}°${s.unit}`;
const T1 = c => `${Math.round(F(c) * 10) / 10}°${s.unit}`;
const time = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const day = t => new Date(t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
const short = t => `${new Date(t).toLocaleDateString([], { weekday: 'short' })} ${time(t)}`;
const local = t => { const d = new Date(t); return new Date(t - d.getTimezoneOffset() * MIN).toISOString().slice(0, 16); };
const minuteNow = () => Math.floor(Date.now() / MIN) * MIN;
// °C limits for typed temperatures, and limits for the other numbers.
const TEMPS = { room: [10, 35], flourT: [0, 35], ddt: [22, 28], fridge: [1, 10] };
const NUM = { flour: [200, 4000], loaves: [1, 8], glass: [80, 500], freezeN: [1, 7], hydration: [55, 95], salt: [1, 3], coldHours: [8, 48] };
const SELECT = ['cup', 'perBake', 'starter', 'feed'], TEXT = ['starterIs', 'freeze', 'mixin', 'vessel', 'saltType'], CHECK = ['warm', 'cold', 'mixer'];

function fill() { // state to controls, leaving the one being typed in alone
  const set = (id, v) => { if ($(id) !== document.activeElement) $(id).value = v; };
  for (const k in TEMPS) set(k, Math.round(F(s[k]) * 2) / 2);
  for (const k of [...Object.keys(NUM), ...SELECT, ...TEXT]) set(k, k === 'hydration' ? p.d.hydration : s[k]);
  set('roomEasy', [18, 21, 25].includes(s.room) ? s.room : 'x');
  for (const o of $('roomEasy').options) if (+o.value) o.textContent = `${{ 18: 'Cool', 21: 'Normal', 25: 'Warm' }[o.value]}, about ${T(+o.value)}`;
  for (const el of document.querySelectorAll('[name=have]')) el.checked = s.have.includes(el.value);
  for (const k of CHECK) $(k).checked = s[k];
  for (const k of ['effort', 'unit']) document.querySelector(`[name=${k}][value=${s[k]}]`).checked = true;
  document.querySelector(`[name=first][value=${s.first ? 'yes' : 'no'}]`).checked = true;
  for (const el of document.querySelectorAll('[data-exp]')) el.hidden = s.first;
  for (const el of document.querySelectorAll('[data-first]')) el.hidden = !s.first;
  set('start', local(p.start));
}
function draw() {
  s.freezeN = Math.max(1, Math.min(s.freezeN, s.loaves - 1));
  p = plan(s, T, minuteNow());
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
  fill();
  $('ready').textContent = `Ready to slice ${short(p.end)}`;
  $('sum').textContent = `${s.loaves} ${s.loaves > 1 ? 'loaves' : 'loaf'}, about ${p.hands} minutes of work over ${dur(Math.round((p.end - p.bakeStart) / HOUR) * HOUR)}.`;
  if (p.prep.length) $('sum').textContent = `About ${STARTER_DAYS} days to make your starter, then ${p.hands} minutes of work over ${dur(Math.round((p.end - p.bakeStart) / HOUR) * HOUR)}.`;
  $('starterHint').textContent = { none: `We’ll show you how to make one. Allow about ${STARTER_DAYS} days.`, ripe: '', feed: '' }[s.starterIs];
  $('starterBox').hidden = !p.prep.length;
  $('prep').innerHTML = p.prep.map(x => `<li class="${s.done[x.id] ? 'done' : ''}"><time datetime="${new Date(x.t).toISOString()}">${new Date(x.t).toLocaleDateString([], { day: 'numeric', month: 'short' })}<small>5 min work</small></time><div><h3>${x.title}</h3><p>${x.body}</p></div>
    <input type="checkbox" id="done-${x.id}" data-done="${x.id}" aria-label="Done: ${x.title}"${s.done[x.id] ? ' checked' : ''}></li>`).join('');
  $('kit').innerHTML = KIT.map(([id, name, why]) => `<li><label><input type="checkbox" id="kit-${id}" data-kit="${id}"${s.kit[id] ? ' checked' : ''}>${name}${why ? `<small>${why}</small>` : ''}</label></li>`).join('');
  $('coldOut').textContent = `${s.coldHours} hours`;
  document.querySelector('[data-if=cold]').hidden = !s.cold;
  document.querySelector('[data-if=freeze]').hidden = s.freeze === 'none';
  $('startHint').textContent = s.start ? '' : 'Following the current time until you tick off a step.';

  const d = p.d, each = Math.round(d.size / 10) * 10, rye = d.shares.rye || 0, sug = suggestedWater(s);
  $('flourHint').textContent = `${volume(d.flour / DENSITY.bread, s.cup, 'cup')} of flour. ${s.loaves > 1 ? 'Each loaf is' : 'Makes'} about ${each} g of dough${each > 1400 ? ', which is big. Try more loaves' : each < 450 ? ', which is small. Try fewer loaves' : ''}.`;
  const warn = rye > 50 ? 'Mostly rye makes a dense tin loaf with almost no gluten, so folds are skipped. The timings here are for wheat, so check it early. Adding white flour is easier.'
    : rye > 40 ? 'Over 40% rye turns sticky and dense. Try 10 to 20% first.'
    : ['bread', 'plain'].some(k => d.shares[k] > 50 && s.protein[k] < 10) ? 'Under 10% protein makes a weak dough. Bake in a tin, or mix half with a stronger flour.' : '';
  $('flourWarn').hidden = !warn; $('flourWarn').textContent = warn;
  $('waterOut').textContent = `${d.hydration}% hydration, ${Math.round(d.water)} g to add`;
  $('waterHint').textContent = `Suggested for your flour and effort: ${sug}%. ${d.hydration >= sug + 5 ? 'Yours is wetter: more open but sticky.' : d.hydration <= sug - 5 ? 'Yours is firmer: easy to shape, tighter crumb.' : ''}`;
  mixRows(d);

  const row = (name, g, k, pct) => {
    const ml = g / (DENSITY[k] ?? MIXINS[k][1]);
    return `<tr><td>${name}<small>${pct}%</small></td><td><b>${g < 20 ? +g.toFixed(1) : Math.round(g)} g</b></td><td>${volume(ml, s.cup, 'cup')}</td><td>${volume(ml, s.glass, 'glass')}</td></tr>`;
  };
  const pc = x => Math.round(x / d.flour * 1000) / 10;
  $('ing').innerHTML = `<table><thead><tr><th>Ingredient</th><th>Weight</th><th>Cups</th><th>Glasses</th></tr></thead><tbody>${
    [...d.flours.map(f => [f.name, f.g, f.k]), [`Water at ${T(p.w.temp)}`, d.water, 'water'], ['Active starter', d.starter, 'starter'], ['Salt', d.salt, s.saltType],
      ...(d.extra ? [[MIXINS[s.mixin][0], d.extra, s.mixin]] : [])].map(r => row(...r, pc(r[1]))).join('')
  }</tbody></table><p class="hint">Percentages are of the flour you add. Counting the starter, the dough is ${d.hydration}% water. A scale is far more accurate than cups. Glass: ${s.glass} ml.</p>`;

  const w = p.w, off = Math.abs(w.ideal - w.temp) > .5, sum = Math.round(s.unit === 'F' ? w.base * 1.8 + 96 : w.base);
  $('ddtBox').innerHTML = `<div class="figs"><div><b>${T(w.temp)}</b><span>use water at</span></div><div><b>${T(w.dough)}</b><span>dough after kneading</span></div><div><b>${T(p.avg)}</b><span>average in the first rise</span></div><div><b>${dur(p.bulkH * HOUR)}</b><span>first rise</span></div></div>
    <p class="hint">Water = base ${sum} − kitchen ${T1(s.room)} − flour ${T1(s.flourT)}. ${s.warm ? 'The dough is then held warm.' : 'The dough then drifts toward the kitchen’s temperature, and the schedule allows for that.'}</p>
    ${off ? `<p class="warn">${w.ideal > w.temp ? `The formula asks for ${T(w.ideal)} water, which could harm the starter. The plan stops at ${T(w.temp)}, so the dough starts cooler and rises more slowly.` : `The formula asks for water colder than ${T(2)}. Chill the flour too, or expect a faster rise.`}</p>` : ''}`;
  chart(); steps();
  const near = TEMPS_SHOWN.reduce((a, b) => Math.abs(b - p.avg) < Math.abs(a - p.avg) ? b : a), h = f => c => dur(f(c) * HOUR), first = h(pointage), last = h(appret);
  $('bulk').tBodies[0].innerHTML = TEMPS_SHOWN.map(c => `<tr${c === near ? ' class="on"' : ''}><td>${T(c)}</td><td>${first(c)}</td><td>${last(c)}</td></tr>`).join('');
}
function mixRows(d) { // rebuilt only when the set of flours changes, so typing keeps focus
  const box = $('mix'), key = s.have.join();
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = `<div class="top"><span>Flour</span><span>Share %</span><span>Protein %</span></div>` + s.have.map(k => `<div><span>${FLOURS[k].name}</span>
      <input id="share-${k}" type="number" min="0" max="100" step="5" inputmode="numeric" aria-label="${FLOURS[k].name}, share">${FLOURS[k].protein ? `<input id="protein-${k}" type="number" min="7" max="17" step="0.1" inputmode="decimal" aria-label="${FLOURS[k].name}, protein">` : '<span></span>'}</div>`).join('');
  }
  for (const k of s.have) for (const [id, v] of [[`share-${k}`, Math.round(s.shares?.[k] ?? d.shares[k])], [`protein-${k}`, s.protein[k]]]) if ($(id) && $(id) !== document.activeElement) $(id).value = v;
}
function steps() {
  const now = Date.now(), next = p.steps.find(x => !s.done[x.id]), n = nightSteps(p); let last = '';
  $('nightBox').hidden = !n.length;
  $('nightText').textContent = `${n.length} ${n.length > 1 ? 'steps fall' : 'step falls'} at night, between ${time(new Date(2026, 0, 1, 23))} and ${time(new Date(2026, 0, 1, 6, 30))}.`;
  $('science').textContent = allOpen ? 'Hide all details' : 'Show all details'; $('science').setAttribute('aria-pressed', allOpen);
  $('steps').innerHTML = p.steps.map(x => {
    const dd = day(x.t), head = dd === last ? '' : `<li class="day">${dd}</li>`; last = dd;
    const pic = picture(x.id, p.rise, s.vessel), early = p.prep.length && x.id === p.steps[0].id;
    const live = x === next && s.start && Math.abs(now - x.t) > 5 * MIN;
    return `${head}<li class="${s.done[x.id] ? 'done' : x === next ? 'next' : ''}"><time datetime="${new Date(x.t).toISOString()}">${time(x.t)}<small>${x.active ? `${x.active} min work` : ''}${isNight(x.t) && x.active ? ' at night' : ''}</small></time>
      <div><h3>${x.title}</h3>${x.fr ? `<p class="fr" lang="fr">${x.fr}</p>` : ''}<p>${x.body}</p>${s.first ? pic + (HELP[x.id] ? `<p class="help"><b>If it looks wrong:</b> ${HELP[x.id]}</p>` : '') : ''}${x.facts.length || x.why ? `<details data-step="${x.id}"${allOpen || open.has(x.id) ? ' open' : ''}><summary>Details</summary>${s.first ? '' : pic}${x.facts.length ? `<div class="facts">${x.facts.map(f => `<span>${f[0]} <b>${f[1]}</b></span>`).join('')}</div>` : ''}${x.why ? `<p class="why">${x.why}</p>` : ''}</details>` : ''}
      ${live && (early || x.id !== p.steps[0].id) ? `<button type="button" data-now="${x.id}">${early ? 'My starter is ready, start baking now' : 'I’m doing this now, move the rest'}</button>` : ''}</div>
      <input type="checkbox" id="done-${x.id}" data-done="${x.id}" aria-label="Done: ${x.title}"${s.done[x.id] ? ' checked' : ''}></li>`;
  }).join('');
  $('later').innerHTML = p.later ? `<div><h3>${p.later.title}</h3><p>${p.later.body} Start about ${p.later.lead < 4 ? '4' : '4½'} hours before you want to eat.</p></div>` : '';
}
function chart() {
  const box = $('chart'), W = box.clientWidth; if (!W) return; const H = 260; const L = 44, R = 12, top = 22, bot = 200;
  const a = p.bakeStart, z = p.end, X = t => L + (t - a) / (z - a) * (W - L - R), Y = c => bot - c / 30 * (bot - top);
  const night = []; const d0 = new Date(a); d0.setHours(-1, 0, 0, 0);
  for (let i = 0; i < 9; i++) { const n = new Date(d0); n.setDate(n.getDate() + i); const e = new Date(n); e.setHours(30, 30, 0, 0); const f = Math.max(n, a), g = Math.min(e, z); if (g > f) night.push([f, g]); }
  const line = p.trace.map((q, i) => `${i ? 'L' : 'M'}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join('');
  const gap = [3, 6, 12, 24, 48].find(h => h * HOUR / (z - a) * (W - L - R) > 84) || 48, ticks = [];
  const t = new Date(a); t.setHours(0, 0, 0, 0); for (; t < z; t.setHours(t.getHours() + gap)) if (t >= a && X(+t) < W - 30) ticks.push(+t);
  const bake = p.steps.find(x => x.id === 'bake0').t, grid = [0, 10, 20, 30];
  box.innerHTML = `<svg role="img" aria-label="Dough temperature from ${T(p.w.dough)} after mixing to ${T(p.trace.at(-1)[1])} before baking">
    ${night.map(n => `<rect x="${X(n[0])}" y="${top}" width="${X(n[1]) - X(n[0])}" height="${bot - top + 24}" fill="var(--night)"/>${X(n[1]) - X(n[0]) > 44 ? `<text x="${X(n[0]) + 6}" y="${top + 16}">Night</text>` : ''}`).join('')}
    ${grid.map(c => `<path d="M${L} ${Y(c)}H${W - R}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(c) + 4}" text-anchor="end">${Math.round(F(c))}°</text>`).join('')}
    <path d="${line}" fill="none" stroke="var(--crust)" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M${X(bake)} ${top}V${bot}" stroke="var(--ink)" stroke-dasharray="3 4"/><text x="${X(bake) - 6}" y="${bot - 8}" text-anchor="end">Into the oven</text>
    ${p.steps.filter(x => x.active).map(x => `<rect x="${X(x.t)}" y="${bot + 8}" width="${Math.max(3, X(x.t + x.active * MIN) - X(x.t))}" height="14" fill="var(--blue)"/>`).join('')}
    ${ticks.map(k => `<text x="${X(k)}" y="${bot + 42}" text-anchor="middle">${time(k)}</text>`).join('')}
    <path id="hair" stroke="var(--ink)"/></svg><div id="tip" hidden></div><p class="hint">The short bars show when you are needed.</p>`;
  const svg = box.firstChild;
  svg.onpointermove = e => {
    const x = Math.min(W - R, Math.max(L, e.clientX - svg.getBoundingClientRect().left)), at = a + (x - L) / (W - L - R) * (z - a);
    const q = p.trace.reduce((m, r) => Math.abs(r[0] - at) < Math.abs(m[0] - at) ? r : m), on = Math.abs(q[0] - at) < HOUR / 2;
    const st = p.steps.filter(v => v.t <= at).at(-1);
    $('hair').setAttribute('d', `M${x} ${top}V${bot + 22}`); const tip = $('tip'); tip.hidden = false;
    tip.textContent = `${short(at)}${on ? `, dough ${T(q[1])}` : ''}${st ? `, ${st.title.toLowerCase()}` : ''}`;
    tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, x - tip.offsetWidth / 2))}px`;
  };
  svg.onpointerleave = () => { $('hair').setAttribute('d', ''); $('tip').hidden = true; };
}
function change(e) {
  const el = e.target, k = el.id || el.name;
  if (el.name === 'effort') {
    const { cold, vessel } = EFFORT[el.value]; Object.assign(s, { effort: el.value, hydration: null, cold, vessel, shift: {}, done: {} });
  } else if (el.name === 'first') {
    s.first = el.value === 'yes';
    if (s.first) Object.assign(s, { effort: 'low', cold: false, vessel: 'tin', hydration: null, shares: null, feed: 2, starter: 40, salt: 1.8, freeze: 'none', mixin: 'none', shift: {}, done: {} });
  } else if (el.name === 'have') {
    const next = Object.keys(FLOURS).filter(f => f === el.value ? el.checked : s.have.includes(f));
    if (next.length) Object.assign(s, { have: next, shares: null, hydration: null }); else el.checked = true;
  } else if (k === 'roomEasy') { s.room = s.flourT = +el.value; }
  else if (/^(share|protein)-/.test(k)) {
    const [kind, f] = k.split('-'), v = parseFloat(el.value); if (!(v >= +el.min && v <= +el.max)) return;
    if (kind === 'protein') s.protein = { ...s.protein, [f]: v };
    else { // the other flours shrink or grow to keep the total at 100
      const others = s.have.filter(o => o !== f), sum = others.reduce((a, o) => a + p.d.shares[o], 0); if (!others.length) return;
      s.shares = { [f]: v }; for (const o of others) s.shares[o] = (100 - v) * (sum ? p.d.shares[o] / sum : 1 / others.length);
    }
    s.hydration = null;
  } else if (el.name === 'unit') s.unit = el.value;
  else if (k === 'start') { const t = new Date(el.value).getTime(); if (t !== t) return; s.start = t; s.shift = {}; }
  else if (CHECK.includes(k)) s[k] = el.checked;
  else if (TEXT.includes(k)) { s[k] = el.value; if (k === 'freeze' && el.value !== 'none' && s.loaves < 2) s.loaves = 2; }
  else {
    const lim = NUM[k] || TEMPS[k], raw = parseFloat(el.value); if (raw !== raw) return e.type === 'change' && fill();
    let v = TEMPS[k] ? fromUnit(raw) : raw; if (['loaves', 'freezeN', 'flour'].includes(k)) v = Math.round(v);
    if (lim) { if (e.type === 'input' && (v < lim[0] || v > lim[1])) return; v = Math.min(lim[1], Math.max(lim[0], v)); }
    if (k === 'room' && Math.abs(s.flourT - s.room) < .01) s.flourT = v; // flour follows the kitchen until set apart
    s[k] = v; if (k === 'loaves' && v < 2) s.freeze = 'none';
  }
  if (e.type === 'change' && el.type === 'number') setTimeout(() => { el.value = TEMPS[k] ? Math.round(F(s[k]) * 2) / 2 : s[k]; });
  draw();
}
$('form').addEventListener('input', change); $('form').addEventListener('change', change);
$('form').addEventListener('submit', e => e.preventDefault());
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.inc) { s.loaves = Math.min(8, Math.max(1, s.loaves + +b.dataset.inc)); if (s.loaves < 2) s.freeze = 'none'; }
  else if (b.dataset.now) { const x = p.steps.find(v => v.id === b.dataset.now); s.shift[x.id] = (s.shift[x.id] || 0) + minuteNow() - x.t; }
  else if (b.id === 'now') { s.start = null; s.shift = {}; s.done = {}; }
  else if (b.id === 'night') { const r = avoidNight(s, minuteNow()); s.start = r.start; s.coldHours = r.coldHours; s.feed = r.feed; s.shift = {}; }
  else if (b.id === 'autoMix') { s.shares = null; s.hydration = null; }
  else if (b.id === 'science') { allOpen = !allOpen; open.clear(); }
  else if (b.id === 'reset') { s = { ...structuredClone(DEFAULTS), unit: s.unit }; }
  else if (b.id === 'print') return print();
  else if (b.id === 'ics') return calendar();
  else return;
  draw();
});
$('kit').addEventListener('change', e => { const id = e.target.dataset.kit; s.kit[id] = e.target.checked; draw(); $(`kit-${id}`).focus(); });
for (const list of ['steps', 'prep']) $(list).addEventListener('change', e => {
  const id = e.target.dataset.done; if (!id) return;
  s.start ??= p.start; s.done[id] = e.target.checked; draw(); $(`done-${id}`)?.focus();
});
$('steps').addEventListener('toggle', e => { const id = e.target.dataset.step; if (id) open[e.target.open ? 'add' : 'delete'](id); }, true);
function calendar() {
  const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), esc = v => v.replace(/([\\;,])/g, '\\$1');
  const fold = l => { const out = []; let cur = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } return [...out, cur].join('\r\n'); };
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sourdough planner//EN', ...[...p.prep, ...p.steps].flatMap(x => ['BEGIN:VEVENT', `UID:${x.id}-${p.start}@sourdough-planner`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(x.t)}`, `DTEND:${z(x.t + Math.max(5, x.active) * MIN)}`,
    `SUMMARY:${esc('Bread: ' + x.title)}`, `DESCRIPTION:${esc([x.body, ...x.facts.map(f => f.join(' '))].join(' '))}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Bread', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); l.download = 'sourdough.ics'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1e4);
}
let width = 0; new ResizeObserver(() => { const w = $('chart').clientWidth; if (w !== width) { width = w; if (p) chart(); } }).observe($('chart'));
setInterval(() => { if (!$('form').contains(document.activeElement) || !s.start) draw(); }, MIN);
draw();
