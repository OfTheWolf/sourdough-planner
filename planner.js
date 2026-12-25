// Pure baking maths: no DOM. All temperatures in °C, times in ms, weights in g.
export const MIN = 6e4, HOUR = 36e5;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Dough °C, bulk hours, target rise %. The Sourdough Journey dough temping guide:
// 20% starter, 75% hydration, 10% wholewheat, followed by a cold proof.
export const BULK = [[18, 16.5, 100], [19, 16, 95], [20, 14, 85], [21, 12, 75], [22, 10, 65], [23, 8, 55],
  [24, 7, 50], [25, 6, 40], [26, 5.5, 30], [27, 5.5, 30]];
const lerp = (table, x, col) => {
  if (x <= table[0][0]) return table[0][col];
  for (let i = 1; i < table.length; i++) {
    const a = table[i - 1], b = table[i];
    if (x <= b[0]) return a[col] + (b[col] - a[col]) * (x - a[0]) / (b[0] - a[0]);
  }
  return table.at(-1)[col];
};
// Below 18 °C the guide stops, so keep slowing by the same yeast rule used for proofing.
const warmth = c => 2.2 ** ((24 - c) / 10);
export const bulkHours = c => c < 18 ? 16.5 * warmth(c) / warmth(18) : lerp(BULK, c, 1);
export const targetRise = c => lerp(BULK, c, 2);
// Average slowdown versus 20% starter, from the same author's 5/10/15/20% timetables.
const STARTER = [[5, 1.53], [10, 1.34], [15, 1.16], [20, 1]];

// No separate flour-and-water rest: side-by-side bakes found little benefit, and it makes dough temperature harder to hit.
export const EFFORT = {
  low: { water: -2, folds: [30], preshape: 0, cold: false, vessel: 'tin' },
  medium: { water: 0, folds: [30, 60, 90], preshape: 20, cold: true, vessel: 'pot' },
  high: { water: 5, folds: [45, 90, 135, 180], preshape: 30, cold: true, vessel: 'pot' },
};
// share: % used when mixed with a white flour. water: starting hydration, % of flour, for that flour alone.
export const FLOURS = {
  bread: { name: 'White bread flour', share: 100, water: 70, protein: 12.5 },
  plain: { name: 'Plain (all-purpose) flour', share: 100, water: 66, protein: 10.5 },
  whole: { name: 'Wholemeal wheat flour', share: 20, water: 80 },
  spelt: { name: 'Spelt flour', share: 20, water: 66 },
  rye: { name: 'Rye flour', share: 10, water: 80 },
};
export const DEFAULTS = {
  flour: 500, loaves: 1, have: ['bread'], shares: null, protein: { bread: 12.5, plain: 10.5 }, hydration: null,
  effort: 'medium', start: null, ripe: false, room: 21, flourT: 21, ddt: 25.5, warm: false, mixer: false,
  salt: 2, starter: 20, feed: 2, cold: true, coldHours: 14, fridge: 4, freeze: 'none', freezeN: 1,
  mixin: 'none', vessel: 'pot', perBake: 1, saltType: 'table', cup: 236.6, glass: 200, unit: 'C', shift: {}, done: {},
};
// Percent of each flour. Without custom shares, wholegrains take a modest part and white flour the rest.
export function blend(s) {
  const out = {}, have = s.have.length ? s.have : ['bread'];
  if (s.shares) for (const k of have) out[k] = s.shares[k] ?? 0;
  else {
    const white = have.filter(k => FLOURS[k].share === 100), other = have.filter(k => FLOURS[k].share < 100);
    for (const k of other) out[k] = FLOURS[k].share;
    const rest = 100 - other.reduce((a, k) => a + out[k], 0);
    for (const k of white) out[k] = rest / white.length;
  }
  const sum = Object.values(out).reduce((a, b) => a + b, 0);
  if (!sum) return { [have[0]]: 100 };
  for (const k in out) out[k] = out[k] / sum * 100;
  return out;
}
// Lab water absorption climbs about 0.8 points per point of protein (62.5% at 11.5% protein, 66.4% at 16.6%).
export function suggestedWater(s) {
  const b = blend(s); let w = EFFORT[s.effort].water;
  for (const k in b) w += b[k] / 100 * (FLOURS[k].water + (FLOURS[k].protein ? .8 * (s.protein[k] - FLOURS[k].protein) : 0));
  return Math.round(w);
}
// grams per ml. Flour, starter and extras from King Arthur's weight chart; water is 1 by definition.
const US = 236.6, TBSP = 14.79;
export const DENSITY = { bread: 120 / US, plain: 120 / US, whole: 113 / US, spelt: 99 / US, rye: 106 / US, starter: 227 / US, water: 1,
  table: 18 / TBSP, morton: 16 / TBSP, diamond: 8 / TBSP };
export const MIXINS = { olives: ['Sliced olives', 142 / US, 20], walnuts: ['Chopped walnuts', 113 / US, 20],
  cheddar: ['Grated cheddar', 113 / US, 20], seeds: ['Sunflower or flax seeds', 140 / US, 12], raisins: ['Raisins', 149 / US, 20] };

const FR = [[0, ''], [.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾']];
export function volume(ml, unit, name) {
  if (ml < unit * .24) {
    const tb = Math.floor(ml / 15 + .05), ts = Math.round((ml - tb * 15) / 5 * 4) / 4;
    const q = Math.floor(ts), f = { .25: '¼', .5: '½', .75: '¾' }[ts - q] || '';
    return [tb && `${tb} tbsp`, ts > 0 && `${q || ''}${f} tsp`].filter(Boolean).join(' + ') || '¼ tsp';
  }
  let best;
  for (let w = Math.floor(ml / unit); w <= Math.ceil(ml / unit); w++) for (const [f, s] of FR) for (let tb = 0; tb < 4; tb++) {
    const err = Math.abs((w + f) * unit + tb * 15 - ml) + tb * 2;
    if (w + f && (!best || err < best.err)) best = { err, s: `${w || ''}${s} ${w + (f ? 1 : 0) > 1 ? name + (name.endsWith('s') ? 'es' : 's') : name}${tb ? ` + ${tb} tbsp` : ''}` };
  }
  return best.s;
}

export function dough(s) {
  const flour = s.flour, hydration = s.hydration ?? suggestedWater(s), h = hydration / 100, p = s.starter / 100, salt = s.salt / 100;
  const total = flour * (1 + h + p + salt), starter = flour * p, r = +s.feed, seed = (starter + 20) / (1 + 2 * r);
  const mix = MIXINS[s.mixin], shares = blend(s);
  const flours = Object.keys(FLOURS).filter(k => shares[k] > 0).map(k => ({ k, name: FLOURS[k].name, pct: shares[k], g: flour * shares[k] / 100 }));
  return { total, size: total / s.loaves, flour, flours, shares, starter, water: flour * h, hydration, salt: flour * salt,
    extra: mix ? flour * mix[2] / 100 : 0, seed, feed: seed * r, trueHydration: 100 * (h + p / 2) / (1 + p / 2) };
}
// Four-factor desired dough temperature: water = 4×target − room − flour − starter − friction.
export function water(s) {
  const friction = s.mixer ? 12 : 0, rest = 2 * s.room + s.flourT + friction, ideal = 4 * s.ddt - rest;
  const temp = clamp(ideal, 2, 43);
  return { friction, ideal, temp, dough: (temp + rest) / 4 };
}

export function plan(s, T = c => `${Math.round(c)}°C`, now = Date.now()) {
  const d = dough(s), rye = (d.shares.rye || 0) > 50, E = rye ? { ...EFFORT.low, folds: [] } : EFFORT[s.effort], w = water(s), g = x => `${Math.round(x)} g`;
  if (rye) s = { ...s, vessel: 'tin' }; // rye has too little gluten to stand on its own or be folded
  const t0 = s.start ?? now, steps = [], trace = [];
  const add = (id, t, active, title, body, facts = [], why = '') => steps.push({ id, t, active, title, body, facts, why });
  const N = s.loaves, many = N > 1, frozen = s.freeze === 'none' ? 0 : clamp(s.freezeN, 0, N - 1);
  const raw = s.freeze === 'dough' ? frozen : 0, par = s.freeze === 'par' ? frozen : 0, fresh = N - frozen, ovenN = N - raw;
  const loaves = n => `${n} ${n > 1 ? 'loaves' : 'loaf'}`;

  const peak = { 1: 4.5, 2: 5.5, 5: 8.5 }[s.feed] * warmth(s.room) * HOUR;
  if (!s.ripe) add('feed', t0, 5, s.effort === 'high' ? 'Build the levain' : 'Feed your starter',
    `Stir ${g(d.seed)} starter with ${g(d.feed)} flour and ${g(d.feed)} water. Cover loosely and mark the level on the jar. This makes the ${g(d.starter)} you need plus about 20 g to keep for next time.`,
    [['Ratio', `1:${s.feed}:${s.feed}`], ['Water', T(28)], ['Peaks in about', dur(peak)]],
    'Use it at its peak: domed on top, bubbly and at least doubled. That is when yeast numbers are highest. A bigger feed (1:5:5) takes longer to peak and dilutes the acid, so it tastes milder.');
  const mix = t0 + (s.ripe ? 0 : peak), mixName = MIXINS[s.mixin];
  const list = d.flours.map(f => `${g(f.g)} ${f.name.toLowerCase()}`).join(', ');
  add('mix', mix, s.mixer ? 12 : 10, 'Mix the dough',
    `Stir ${g(d.starter)} starter into ${g(d.water)} water at ${T(w.temp)}. Add ${list} and ${g(d.salt)} salt. ${s.mixer ? 'Mix on low for about 8 minutes.' : 'Mix until no dry flour is left. No kneading.'} Cover and mark the level.`,
    [['Water', T(w.temp)], ['Dough should read', T(w.dough)], ['Water to flour', `${Math.round(d.hydration)}%`]],
    'Take the dough’s temperature now: it predicts the rise better than any clock. Many recipes rest flour and water first (autolyse). Tests found little difference, and the 30 minutes before the first fold does the same job. Salt slows the yeast but helps the dough hold its gas.');

  // Bulk: dough drifts toward the room, and progress adds up at each moment's temperature.
  const tau = 3 * (d.total / 1000) ** (1 / 3), slow = lerp(STARTER, s.starter, 1);
  let c = w.dough, prog = 0, h = 0, sum = 0; const dt = .05;
  while (prog < 1 && h < 60) {
    trace.push([mix + h * HOUR, c]); prog += dt / (bulkHours(c) * slow); sum += c * dt; h += dt;
    if (!s.warm) c += (s.room - c) * dt / tau;
  }
  const bulkH = h, avg = sum / h, rise = targetRise(c), end = mix + h * HOUR;
  E.folds.forEach((m, i) => {
    const lam = s.effort === 'high' && i === 0, inc = mixName && i === Math.min(1, E.folds.length - 1);
    const kind = lam ? 'Laminate the dough' : s.effort === 'high' ? `Coil fold ${i} of 3` : E.folds.length > 1 ? `Stretch and fold ${i + 1} of 3` : 'Fold once';
    add('fold' + i, mix + m * MIN, lam ? 8 : 3, kind,
      (lam ? 'On a wet counter, gently pull the dough into a thin sheet, then fold it in thirds both ways.'
        : s.effort === 'high' ? 'With wet hands, lift the middle and let the ends tuck under. Turn and repeat until it holds its shape.'
        : 'With wet hands, pull one side up and over. Turn the bowl and repeat, four times in all.')
        + (inc ? ` Scatter in ${g(d.extra)} ${mixName[0].toLowerCase()} as you go.` : ''),
      [], i ? '' : lam ? 'A thin, even sheet lines the gluten up in layers, which traps gas for a more open crumb.' : 'Folding and time do the work of kneading. It also evens out the temperature, so the whole dough ferments at one speed.');
  });
  const poolC = (trace[Math.floor(trace.length * .8)] || [0, c])[1];
  const early = 100 - (d.shares.bread || 0) - (d.shares.plain || 0) > 30;
  add('check', mix + bulkH * (early ? .65 : .8) * HOUR, 2, 'Start checking the rise',
    `Look every 30 minutes from here. Stop when the dough is up by about ${Math.round(rise / 5) * 5}%, not doubled.`,
    [['Dough about', T(poolC)], ['Target rise', `${Math.round(rise / 5) * 5}%`]],
    `Warm dough stops earlier because it keeps fermenting while it cools in the fridge. Look for a domed edge, bubbles at the sides and a jiggle when shaken.${early ? ' Wholegrain, spelt and rye usually ferment faster than white flour, so this first check is set earlier.' : ''}`);

  let t = end;
  const split = many ? `Divide into ${N} pieces of about ${g(d.total / N + d.extra / N)}. ` : '';
  if (E.preshape) {
    add('preshape', t, 4 + 3 * N, many ? 'Divide and pre-shape' : 'Pre-shape',
      `${split}Tip onto a lightly floured counter, round ${many ? 'each piece' : 'it'} into a loose ball and rest uncovered.`, [['Rest', `${E.preshape} min`], ['Bulk took', dur(bulkH * HOUR)]],
      'The rest lets the gluten relax, so the final shape is tight without tearing.');
    t += (4 + 3 * N + E.preshape) * MIN;
  }
  const into = s.vessel === 'tin' ? 'an oiled, lined tin, seam down' : 'a rice-floured basket, seam up';
  add('shape', t, 5 * N, many && !E.preshape ? 'Divide and shape' : 'Shape',
    `${E.preshape ? '' : split}Fold the sides in, roll up snugly and pull toward you to tighten the skin. Place in ${into}.`, [], 'Surface tension makes the loaf rise up instead of spreading out.');
  t += 5 * N * MIN;
  if (raw) { add('freeze', t, 5, `Freeze ${loaves(raw)} as dough`,
    'Line the tin or basket with parchment, freeze until solid, then lift out and wrap twice. Label with today’s date.',
    [['Freezer', T(-18)], ['Best within', '1 month']], 'Freeze right after shaping, while the yeast still has food left. Ice crystals kill some yeast and weaken gluten, so expect a slightly smaller, tangier loaf.'); t += 5 * MIN; }

  const V = { pot: { heat: 245, pre: 60, name: 'pot' }, tray: { heat: 245, pre: 45, name: 'stone or tray' }, tin: { heat: 220, pre: 30, name: 'tin' } }[s.vessel];
  let bake;
  if (s.cold) {
    add('cold', t, 2, `Cold proof ${ovenN > 1 ? 'the loaves' : 'the loaf'}`, `Cover well so the skin does not dry out. Leave in the fridge for ${s.coldHours} hours.`,
      [['Fridge', T(s.fridge)], ['Time', `${s.coldHours} h`]],
      `The dough takes hours to cool, so it keeps rising at first. Then everything slows to a crawl, which gives you a long window to bake in and a tangier loaf. Cold dough is also firmer and scores cleanly. ${s.coldHours > 24 ? 'Longer is not better: in one flatbread study, dough held cold lost some volume by 24 hours and much more by 48.' : ''}${d.shares.spelt > 30 && s.coldHours > 12 ? ' Spelt overproofs easily, so keep it under 12 hours.' : ''}`);
    bake = t + s.coldHours * HOUR;
    const k = 2.5 * (d.size / 900) ** (2 / 3);
    for (let x = 0; x <= s.coldHours; x += .25) trace.push([t + x * HOUR, s.fridge + (c - s.fridge) * Math.exp(-x / k)]);
  } else {
    const p = clamp(2 * warmth(s.warm ? c : s.room), 1, 4.5) * HOUR; bake = t + p;
    add('proof', t, 2, 'Proof on the counter', `Cover for about ${dur(p)}. It is ready when a floured fingertip leaves a dent that springs back slowly and not quite all the way.`,
      [['Room', T(s.warm ? c : s.room)], ['About', dur(p)]], 'If the dent springs straight back, wait 20 minutes. If it stays put, bake at once.');
    trace.push([bake, c]);
  }
  add('preheat', bake - V.pre * MIN, 2, 'Heat the oven', `Set it to ${T(V.heat)}. ` + (s.vessel === 'pot' ? 'Put the lidded pot inside so it heats through.' : s.vessel === 'tray' ? 'Heat a stone or upturned tray, with an empty metal tin on the shelf below for steam.' : 'Set the shelf just below the middle.'),
    [['Oven', T(V.heat)], ['Preheat', `${V.pre} min`]], 'The oven air is hot long before the metal is. Stored heat in the pot or stone gives the loaf its first big push.');
  // Lid-on time is fixed by oven spring; the rest grows with loaf weight.
  const k = Math.sqrt(d.size / 900), open = s.vessel === 'tin' ? Math.round(45 * k / 5) * 5 : Math.round(22 * k), covered = s.vessel === 'tin' ? 0 : 20;
  const batches = [];
  for (let i = fresh; i > 0; i -= s.perBake) batches.push([Math.min(i, s.perBake), false]);
  for (let i = par; i > 0; i -= s.perBake) batches.push([Math.min(i, s.perBake), true]);
  let b = bake, ready = bake, core = 96;
  batches.forEach(([n, isPar], i) => {
    const len = isPar ? 25 : covered + open;
    const start = s.vessel === 'tin' ? 'Slide the tin in. A cut down the middle is optional.' : `Turn onto parchment and cut one slash about 1 cm deep at a low angle. ${s.vessel === 'pot' ? 'Lower into the hot pot.' : 'Slide onto the stone and pour a cup of hot water into the tin below.'}`;
    add('bake' + i, b, 5, isPar ? `Part-bake ${loaves(n)} to freeze` : many ? `Bake ${loaves(n)}${batches.length > 1 ? ` (batch ${i + 1} of ${batches.length})` : ''}` : 'Score and bake',
      isPar ? `${start} Bake ${s.vessel === 'pot' ? 'with the lid on' : 'with steam'} for about 25 minutes and take it out while still pale. Cool fully, wrap and freeze.`
        : `${start} ${s.vessel === 'tin' ? `Bake ${open} minutes.` : `Bake 20 minutes ${s.vessel === 'pot' ? 'with the lid on' : 'with steam'}, then ${s.vessel === 'pot' ? 'uncover' : 'remove the water'}, turn down to ${T(230)} and bake about ${open} minutes until deep brown.`}${i === 0 && batches.length > 1 ? ' Keep the other loaves in the fridge until their turn.' : ''}`,
      isPar ? [['Oven', T(V.heat)], ['Centre at least', T(82)]] : [['Oven', covered ? `${T(245)}, then ${T(230)}` : T(220)], ['Centre when done', `${T(core)}–${T(99)}`]],
      i ? '' : `${covered ? 'Steam keeps the skin soft so the loaf can expand. ' : ''}Yeast dies near ${T(55)}, starch sets from about ${T(65)} to ${T(85)}, and the crust browns above ${T(140)}.`);
    b += len * MIN; if (!isPar) ready = b;
    b += 10 * MIN; // reheat pot, load next
  });
  add('cool', ready, 1, 'Cool on a rack', 'Leave it whole for two hours. One hour is the minimum.', [['Cut below', T(35)]],
    'Steam is still moving outward and the starch is still firming up. Cut too soon, the crumb turns gummy.');
  const eat = ready + 2 * HOUR;
  add('eat', eat, 0, 'Slice and eat', 'Keep cut side down for up to 2 days, then slice and freeze the rest. Toast from frozen.', []);

  steps.sort((a, b) => a.t - b.t);
  // "Doing this now" moves a step and everything after it.
  let off = 0;
  for (const x of steps) if (s.shift[x.id]) {
    const from = x.t, by = s.shift[x.id];
    for (const y of steps) if (y.t >= from) y.t += by;
    for (const p of trace) if (p[0] >= from) p[0] += by; else if (p[0] > from + by) p[0] = NaN;
    off += by;
  }
  const later = !frozen ? null : raw ? { n: raw, title: `Bake the frozen ${raw > 1 ? 'loaves' : 'loaf'} later`, lead: 3.9,
    body: `Bake straight from the freezer, do not thaw. Heat the oven to ${T(230)}${s.vessel === 'pot' ? ' with the pot inside' : ''}. Score with a serrated knife. Bake 45 minutes covered, then 10 to 15 uncovered, until the centre reads ${T(98)}. Only use a pot that can take the cold shock: enamelled cast iron can crack.` }
    : { n: par, title: `Finish the part-baked ${par > 1 ? 'loaves' : 'loaf'} later`, lead: 4.3, body: `Thaw wrapped at room temperature, about 3 hours. Bake at ${T(230)} for 10 to 20 minutes until browned. Rest 30 minutes before slicing.` };
  return { steps, trace: trace.filter(p => p[0] === p[0]), d, w, avg, rise, bulkH, start: t0, end: eat + off, later,
    hands: steps.reduce((a, x) => a + x.active, 0), endC: c };
}
export function dur(ms) {
  const m = Math.round(ms / MIN / 5) * 5, h = Math.floor(m / 60);
  return [h && `${h} h`, (m % 60 || !h) && `${m % 60} min`].filter(Boolean).join(' ');
}
// Hands-on steps between 23:00 and 06:30. Bakes that end at night count through the cooling step.
export const isNight = t => { const x = new Date(t), h = x.getHours() + x.getMinutes() / 60; return h >= 23 || h < 6.5; };
export const nightSteps = p => p.steps.filter(x => x.active && isNight(x.t));
export function avoidNight(s, now = Date.now()) {
  const base = Math.ceil((s.start ?? now) / (30 * MIN)) * 30 * MIN;
  let best;
  for (let i = 0; i < 48; i++) for (const h of s.cold ? [s.coldHours, 10, 12, 14, 16, 18, 20, 22, 24] : [s.coldHours]) {
    const start = base + i * 30 * MIN, n = nightSteps(plan({ ...s, start, coldHours: h, shift: {} })).length;
    const score = n * 1000 + i + Math.abs(h - s.coldHours) * .5;
    if (!best || score < best.score) best = { score, n, start, coldHours: h };
  }
  return best;
}
