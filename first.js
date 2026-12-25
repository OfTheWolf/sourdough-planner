// Everything only a first-time baker needs: pictures, kit list and help when a step looks wrong.
const D = '#f6dfb6', E = '#d9a765', C = '#c8641b', L = 'var(--ink)', B = 'var(--blue)'; // dough, dough edge, crust, line, blue
const svg = (alt, body) => `<svg class="pic" viewBox="0 0 200 110" role="img" aria-label="${alt}">${body}</svg>`;
const text = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
const arrow = d => `<path d="${d}" fill="none" stroke="${B}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const jar = (x, y, dome, bubbles) => `<path d="M${x} ${y}Q${x + 25} ${y - dome} ${x + 50} ${y}V80q0 6-6 6h-38q-6 0-6-6Z" fill="${D}"/>${bubbles.map(([a, b, r]) => `<circle cx="${x + a}" cy="${b}" r="${r}" fill="#fff" stroke="${E}"/>`).join('')}
  <path d="M${x} 18V80q0 6 6 6h38q6 0 6-6V18M${x - 4} 18h58" fill="none" stroke="${L}" stroke-width="2.5" stroke-linecap="round"/><path d="M${x - 5} 62h60" stroke="${C}" stroke-width="4"/>`;
const bowl = `<path d="M40 48h120q-6 48-60 48T40 48Z" fill="${B}"/>`;
const tin = `<path d="M48 58h104l-9 38H57Z" fill="#8b93ab"/><path d="M44 58h112" stroke="${L}" stroke-width="4" stroke-linecap="round"/>`;
const slab = (x, w, h) => `<rect x="${x}" y="${80 - h}" width="${w}" height="${h}" rx="${h / 2.4}" fill="${D}" stroke="${E}" stroke-width="2"/>`;

const PICS = {
  feed: svg('Starter level with the band on the jar when fed, then domed at twice the height when ready', jar(28, 62, 0, []) + arrow('M92 52h18m-7-7 7 7-7 7') + jar(124, 40, 16, [[12, 52, 4], [32, 46, 3], [24, 66, 5], [40, 70, 3], [10, 74, 3]]) + text(53, 104, 'Just fed') + text(149, 104, 'Ready')),
  mix: svg('A rough, sticky dough in a bowl', `<path d="M46 50q8-20 24-14 10-18 28-8 16-12 26 4 20-4 30 18Z" fill="${D}" stroke="${E}" stroke-width="2"/>${bowl}<path d="M118 44 150 8" stroke="${E}" stroke-width="7" stroke-linecap="round"/>` + text(100, 108, 'Rough and sticky is right')),
  knead: svg('A smoother dough in the bowl', `<path d="M46 50q6-34 54-34t54 34Z" fill="${D}" stroke="${E}" stroke-width="2"/>${bowl}` + text(100, 108, 'Smoother, still a bit sticky')),
  fold: svg('Seen from above, each of four sides of the dough is pulled up and over the middle', `<circle cx="100" cy="50" r="46" fill="${B}"/><rect x="70" y="20" width="60" height="60" rx="16" fill="${D}" stroke="${E}" stroke-width="2"/>${[0, 90, 180, 270].map(a => `<g transform="rotate(${a} 100 50)">${arrow('M100 14v22m-6-7 6 7 6-7')}</g>`).join('')}` + text(100, 108, 'Pull each side over the middle')),
  shape: svg('Pat the dough flat, fold the sides in, then roll it up', `<g transform="translate(0 -16)">` + slab(8, 52, 12) + arrow('M68 72h12m-5-5 5 5-5 5') + slab(88, 38, 24) + `<path d="M107 58v20" stroke="${E}" stroke-width="2"/>` + arrow('M132 72h12m-5-5 5 5-5 5') + slab(152, 40, 34) + `<path d="M172 64q10-8 8 6t-16 2" fill="none" stroke="${E}" stroke-width="2"/>` + text(34, 100, 'Pat') + text(107, 100, 'Fold in') + text(172, 100, 'Roll') + '</g>'),
  proof: svg('A fingertip leaves a shallow dent in the risen dough', `<path d="M50 60Q58 34 86 34q8 0 12 8t12-6q34-2 40 24Z" fill="${D}" stroke="${E}" stroke-width="2"/>${tin}<path d="M97 4v28" stroke="#c98f6a" stroke-width="13" stroke-linecap="round"/>` + text(100, 108, 'The dent fills back slowly')),
  bake: svg('A tall brown loaf in its tin', `<path d="M46 60Q44 20 100 18t54 42Z" fill="${C}"/><path d="M66 36q34-12 68 0" fill="none" stroke="${D}" stroke-width="5" stroke-linecap="round"/>${tin}` + text(100, 108, 'Deep brown, not pale')),
  cool: svg('A loaf out of its tin on a wire rack', `<path d="M52 76V46q0-22 48-22t48 22v30Z" fill="${C}"/><path d="M68 40q32-10 64 0" fill="none" stroke="${D}" stroke-width="5" stroke-linecap="round"/><path d="M34 80h132M46 80v10m27-10v10m27-10v10m27-10v10m27-10v10" stroke="${L}" stroke-width="3" stroke-linecap="round"/>` + text(100, 106, 'Out of the tin, on a rack')),
};
const check = rise => {
  const top = 80 - 28 * (1 + rise / 100);
  const box = (x, y) => `<rect x="${x}" y="${y}" width="56" height="${86 - y}" fill="${D}"/><path d="M${x} 14V82q0 4 4 4h48q4 0 4-4V14" fill="none" stroke="${L}" stroke-width="2.5"/><path d="M${x - 5} 52h66" stroke="${C}" stroke-width="4"/>`;
  return svg(`Dough marked at the start, then risen by ${rise}%`, box(24, 52) + arrow('M92 52h16m-7-7 7 7-7 7') + box(120, top) + text(52, 104, '4 cm') + text(148, 104, `${Math.round(4 * (1 + rise / 100) * 2) / 2} cm`));
};
export const picture = (id, rise) => id === 'check' ? check(rise) : PICS[id.startsWith('fold') ? 'fold' : id.startsWith('bake') ? 'bake' : { autolyse: 'mix', mix: 'knead', preshape: 'shape' }[id] || id] || '';

export const HELP = {
  feed: 'Not doubled by the next step? Wait longer or move it somewhere warmer. If it never doubles, feed it again and bake another day.',
  autolyse: 'Lumpy and sticky is fine. Only dry patches matter, so work those in.',
  mix: 'It feels slimy at first, then comes back together. It will stick to your hands. Don’t add flour.',
  fold0: 'Wet hands stop it sticking. If the dough starts to tear, stop there. That is enough.',
  check: 'Hardly risen? Give it another half hour and look again. A cool kitchen can add hours. Gone past the mark? Move on to shaping now.',
  shape: 'Very sticky? Flour the counter lightly and work fast. A simple roll is fine. The tin should be no more than two-thirds full.',
  proof: 'Unsure? Bake when the dough looks puffy and wobbles when you nudge the tin.',
  preheat: 'Ovens often run cooler or hotter than the dial says. A cheap oven thermometer helps.',
  bake0: 'Browning too fast? Lay foil on top. No thermometer? Tip it out and tap the base: it should sound hollow.',
  cool: 'It smells ready, but hot bread is gummy inside. Waiting is part of the bake.',
  eat: 'Dense or gummy? That usually means a young starter or too short a first rise. Give both rises longer next time. It still makes good toast.',
};
export const KIT = [
  ['scale', 'Kitchen scale', 'Cups work, but weighing is the easiest way to get it right'], ['bowl', 'Large mixing bowl'],
  ['jar', 'Glass jar and a rubber band', 'For the starter. The band marks its level'], ['box', 'Clear, straight-sided tub', 'So you can see the dough rise. A bowl also works'],
  ['tin', 'Loaf tin, 900 g (2 lb)', 'About 22 cm long. One for each 500 g of flour'], ['paper', 'Baking paper or oil', 'To stop the loaf sticking'],
  ['towel', 'Clean tea towel or lid', 'To cover the dough'], ['rack', 'Wire rack', 'An oven shelf works too'],
  ['probe', 'Food thermometer', 'Optional. It takes the guesswork out of water and baking'],
];
