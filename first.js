// Everything only a first-time baker needs: pictures, kit list and help when a step looks wrong.
const photo = (file, alt, caption) => `<figure class="pic"><img src="photos/${file}.webp" width="720" height="480" loading="lazy" alt="${alt}"><figcaption>${caption}</figcaption></figure>`;
const PHOTOS = {
  feed: ['feed', 'A glass jar full to the brim with starter, bubbles all through it', 'Ready to use: risen high and full of bubbles'],
  autolyse: ['autolyse', 'Hands covered in shaggy dough above a glass bowl', 'Rough and sticky is right'],
  mix: ['knead', 'A hand pressing dough in a bowl', 'Press, fold and turn. Yours will be softer and stickier'],
  fold: ['fold', 'Fingers stretching soft dough up from the edge of a bowl', 'Pull one side up, then lay it over the middle'],
  preshape: ['divide', 'A baker cutting dough on a wooden board', 'Cut cleanly, and handle it as little as you can'],
  shape: ['shape', 'Two hands cupped around a smooth ball of dough on a floured counter', 'A smooth, lightly tight skin is what you want'],
  cool: ['cool', 'A loaf resting on a wire rack', 'On a rack, so the base stays crisp'],
};
const TIN = ['tin', 'Proofed dough filling a metal loaf tin', 'Puffy and filling the tin. The cuts come just before baking'], BASKET = ['basket', 'Two proofed loaves in cloth-lined baskets', 'Puffy, with a few bubbles under the skin'];
export function picture(id, rise, vessel) {
  if (id === 'check') return photo('check', 'Risen dough in a bowl, domed with small bubbles on top', `Domed and bubbly. If it started 4 cm deep, stop at about ${Math.round(4 * (1 + rise / 100) * 2) / 2} cm`);
  if (id === 'proof' || id === 'cold') return photo(...(vessel === 'tin' ? TIN : BASKET));
  if (id.startsWith('bake')) return vessel === 'tin' ? photo('baked', 'Hands lifting a golden brown loaf out of its tin', 'Well browned, and it slips out of the tin') : photo('score', 'A blade cutting lines into a floured loaf', 'Cut quickly, about 1 cm deep');
  const p = PHOTOS[id.startsWith('fold') ? 'fold' : id];
  return p ? photo(...p) : '';
}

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
