// Makes the dawn copies of the cloud textures: public/assets/images/sky/cloud-<name>-dawn.webp.
//
// At dawn the clouds are lit by a sun still under the horizon: the far veil rose, the bank peach, the near puffs pale
// gold, each at 65% of the night texture's alpha. (It used to be a CSS filter turning them plain white,
// brightness(0) invert(1) opacity(0.7), recomputed as the layers moved; these copies bake the colour in once.)
// Run after scripts/make_sky.py whenever the night textures change:  node scripts/make_dawn_clouds.mjs
import sharp from 'sharp';

const SKY = new URL('../public/assets/images/sky/', import.meta.url);
const TINT = { veil: [232, 196, 212], bank: [246, 204, 178], puffs: [255, 226, 196] };
const STRENGTH = 0.65;
for (const name of ['veil', 'bank', 'puffs']) {
  const src = new URL(`cloud-${name}.webp`, SKY).pathname;
  const out = new URL(`cloud-${name}-dawn.webp`, SKY).pathname;
  const { width, height } = await sharp(src).metadata();
  // the tint, and the night texture's alpha at STRENGTH (done by hand: sharp runs extractChannel after linear, whatever the order here)
  const alpha = await sharp(src).extractChannel('alpha').raw().toBuffer();
  const rgba = Buffer.alloc(width * height * 4, 255);
  const [r, g, b] = TINT[name];
  for (let i = 0; i < alpha.length; i++) {
    rgba[i * 4] = r;
    rgba[i * 4 + 1] = g;
    rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = Math.round(alpha[i] * STRENGTH);
  }
  await sharp(rgba, { raw: { width, height, channels: 4 } })
    .webp({ quality: 82, alphaQuality: 80, effort: 6 })
    .toFile(out);
  console.log(out);
}
