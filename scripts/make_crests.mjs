// Draws the Ascension Grid's art (four heraldic crests and the engraved frame behind them) as
// SVG files. All of it is original, built from a few brush-stroke primitives in two tones.
// Run from the repo root:  node scripts/make_crests.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

/* ───────────────────────── 2. Small SVG helpers ───────────────────────── */
const f = (n) => Math.round(n * 10) / 10;
const TAU = Math.PI * 2;
const polar = (r, deg, cx = 0, cy = 0) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
const pt = (p) => `${f(p[0])} ${f(p[1])}`;
const poly = (pts, close = true) => 'M' + pts.map(pt).join('L') + (close ? 'Z' : '');
const path = (d, attrs = '') => `<path d="${d}" ${attrs}/>`;
const circ = (x, y, r, attrs = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${attrs}/>`;
const group = (inner, attrs = '') => `<g ${attrs}>${inner}</g>`;
const mirrored = (inner) => inner + group(inner, 'transform="scale(-1 1)"');
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/* A point and unit normal on a cubic Bezier. */
function bez(c, t) {
  const u = 1 - t;
  const p = [0, 1].map((i) => u*u*u*c[0][i] + 3*u*u*t*c[1][i] + 3*u*t*t*c[2][i] + t*t*t*c[3][i]);
  const d = [0, 1].map((i) => 3*u*u*(c[1][i]-c[0][i]) + 6*u*t*(c[2][i]-c[1][i]) + 3*t*t*(c[3][i]-c[2][i]));
  const l = Math.hypot(d[0], d[1]) || 1;
  return { p, t: [d[0]/l, d[1]/l], n: [-d[1]/l, d[0]/l] };
}
/* A closed outline around a curve whose width follows width(t). The engraver's brush stroke. */
function taper(c, width, steps = 22) {
  const a = [], b = [];
  for (let i = 0; i <= steps; i++) {
    const s = bez(c, i / steps), w = width(i / steps) / 2;
    a.push([s.p[0] + s.n[0]*w, s.p[1] + s.n[1]*w]);
    b.push([s.p[0] - s.n[0]*w, s.p[1] - s.n[1]*w]);
  }
  return poly(a.concat(b.reverse()));
}
/* The half of a tapered stroke on one side of its spine: where the engraver puts the shading. */
function half(c, width, side = 1, steps = 22) {
  const a = [], b = [];
  for (let i = 0; i <= steps; i++) {
    const s = bez(c, i / steps), w = width(i / steps) / 2 * side;
    a.push(s.p); b.push([s.p[0] + s.n[0]*w, s.p[1] + s.n[1]*w]);
  }
  return poly(a.concat(b.reverse()));
}
const curve = (c) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`;

/* ───────────────────────── 3. Crest artwork (original, drawn in code) ─────────────────────────
   Two tones only: the plate (class "p", pale) and the engraver's cuts (class "c", dark lines).
   The whole layer is faded as one, so overlaps never build up. */
const PLATE = 'fill="#dbe8f1"', CUT = 'fill="none" stroke="#3a4b58" stroke-linecap="round"';
const shade = (d, id = 'hatch') => path(d, `fill="url(#${id})"`);
const cut = (d, w = 1.6) => path(d, `${CUT} stroke-width="${w}"`);
const plate = (d, extra = '') => path(d, `${PLATE} ${extra}`);
const edged = (d, w = 1.6) => path(d, `fill="#dbe8f1" stroke="#3a4b58" stroke-width="${w}" stroke-linejoin="round"`);

/* A curling leaf or lock: broad at the base, pointed at the tip, one cut down the middle. */
function leaf(c, w, cuts = true) {
  const wf = (t) => w * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), 0.75);
  let s = edged(taper(c, wf), 1.3);
  if (cuts && w > 8) s += shade(half(c, wf));
  if (cuts) s += cut(curve(c), 1.2);
  return s;
}
/* Acanthus: a stem with curled lobes thrown off one side. dir = +1 / -1 picks the side. */
function acanthus(c, w, dir = 1, lobes = 5) {
  let s = '';
  for (let i = 0; i < lobes; i++) {
    const t = 0.08 + i * (0.82 / lobes), a = bez(c, t), len = w * (3.1 - i * 0.3);
    const out = [a.n[0] * dir, a.n[1] * dir];
    const at = (o, al) => [a.p[0] + out[0]*o*len + a.t[0]*al*len, a.p[1] + out[1]*o*len + a.t[1]*al*len];
    const main = [a.p, at(0.55, -0.05), at(0.95, 0.35), at(0.62, 0.78)];
    s += leaf(main, w * (1.15 - i * 0.08));
    s += leaf([at(0.25, 0.05), at(0.62, -0.2), at(0.92, -0.16), at(1.02, 0.06)], w * 0.55, false);
    s += leaf([at(0.35, 0.34), at(0.52, 0.42), at(0.5, 0.66), at(0.3, 0.68)], w * 0.42, false);
    s += cut(curve([at(0.14, 0.14), at(0.52, 0.16), at(0.7, 0.4), at(0.6, 0.6)]), 1);
  }
  return s + leaf(c, w * 1.1) + cut(curve(c.map((p) => [p[0] + 3, p[1] + 3])), 0.9);
}
/* A tight spiral, as at the end of a scroll. */
function volute(x, y, r, dir = 1, start = 0, turns = 1.6) {
  const pts = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44, a = start + dir * t * turns * TAU, rr = r * (1 - 0.78 * t);
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  return path(poly(pts, false), `fill="none" stroke="#dbe8f1" stroke-width="${f(Math.max(2.5, r * 0.2))}" stroke-linecap="round"`) + circ(...pts[44], r * 0.13, PLATE);
}
function feather(x, y, deg, len, wid) {
  const d = `M0 0C${f(len*.2)} ${f(-wid)} ${f(len*.8)} ${f(-wid*.8)} ${f(len)} 0C${f(len*.8)} ${f(wid*.55)} ${f(len*.25)} ${f(wid*.7)} 0 0Z`;
  let s = edged(d, 1.3) + cut(`M${f(len*.08)} 0Q${f(len*.5)} ${f(-wid*.22)} ${f(len*.9)} -1`, 1);
  for (let k = 0.28; k < 0.8; k += 0.13) s += cut(`M${f(len*k)} ${f(-wid*.12)}l${f(len*.07)} ${f(-wid*.42)}M${f(len*k)} ${f(wid*.04)}l${f(len*.07)} ${f(wid*.3)}`, 0.7);
  return group(s, `transform="translate(${f(x)} ${f(y)}) rotate(${f(deg)})"`);
}
/* The left wing; mirror it for the right. */
function wing() {
  const arm = [[-52, -108], [-150, -250], [-276, -172], [-382, -236]];
  let s = '';
  for (let i = 0; i < 15; i++) {                       // long flight feathers, hanging
    const t = i / 14, a = bez(arm, t).p;
    s += feather(a[0], a[1] + 14, 96 + t * 80, 92 + t * 46 - (t > 0.8 ? (t - 0.8) * 230 : 0), 15);
  }
  for (let i = 0; i < 17; i++) {                       // middle coverts
    const t = i / 17, a = bez(arm, t).p;
    s += feather(a[0], a[1] + 4, 118 + t * 62, 50 + t * 18, 10);
  }
  for (let i = 0; i < 24; i++) {                       // small coverts along the leading edge
    const t = i / 24, a = bez(arm, t).p;
    s += feather(a[0], a[1] - 3, 140 + t * 46, 24, 7);
  }
  return s + edged(taper(arm, (t) => 22 - 17 * t)) + cut(curve(arm), 1.4) + leaf([[-382, -236], [-402, -250], [-414, -268], [-412, -290]], 11);
}
/* A fleur-de-lis on a long finial stem, pointing "up" before rotation. */
function fleur(x, y, deg, k = 1) {
  const s =
    plate('M0 -30C8 -20 9 -10 3 -1L-3 -1C-9 -10 -8 -20 0 -30Z') +
    mirrored(plate('M3 -1C6 -14 16 -18 21 -10C24 -4 19 2 14 0C18 -3 17 -9 12 -8C7 -7 7 -1 6 3Z')) +
    plate('M-11 3H11V8H-11Z') + plate('M-3 8H3L1.6 34H-1.6Z') + plate('M0 30L5 40L0 52L-5 40Z') + cut('M0 -24V-4', 1.2);
  return group(s, `transform="translate(${f(x)} ${f(y)}) rotate(${deg}) scale(${k})"`);
}
const fleurArc = (r = 352, cy = 6) => mirrored([-164, -147, -129].map((a) => { const p = polar(r, a, 0, cy); return fleur(p[0], p[1], a + 90, 0.95); }).join(''));

function rosette(x, y, r, petals = 8) {
  let s = circ(x, y, r, PLATE) + circ(x, y, r * 0.72, `${CUT} stroke-width="1.2"`) + circ(x, y, r * 0.26, 'fill="#3a4b58"');
  for (let i = 0; i < petals; i++) { const a = i * 360 / petals; s += cut(`M${pt(polar(r * 0.34, a, x, y))}L${pt(polar(r * 0.7, a, x, y))}`, 1); }
  return s;
}
/* A coronet: a jewelled band, five fleurons and two arches meeting under an orb. */
function crown(y, k = 1) {
  let s = '';
  s += edged('M-68 2C-52 -52 -22 -66 0 -66C22 -66 52 -52 68 2L56 2C44 -36 22 -52 0 -52C-22 -52 -44 -36 -56 2Z');
  for (let i = -5; i <= 5; i++) s += circ(i * 10.5, -59 + i * i * 1.7, 2.3, 'fill="#3a4b58"');
  s += mirrored(edged('M-74 4C-86 -14 -100 -12 -106 -30C-90 -28 -88 -40 -74 -42C-76 -30 -60 -30 -58 -18C-52 -24 -52 -36 -42 -38C-38 -22 -44 -12 -34 -6L-34 4Z'));
  s += rosette(-72, -30, 17) + rosette(72, -30, 17) + rosette(0, -36, 21, 10);
  s += mirrored(plate('M-30 -8C-44 -26 -30 -40 -22 -30C-20 -42 -8 -36 -16 -24C-12 -18 -14 -10 -18 -6Z'));
  s += edged('M-80 0C-40 -10 40 -10 80 0L76 22C40 14 -40 14 -76 22Z');
  for (let i = -3; i <= 3; i++) s += path(`M${i*20 - 5} ${f(8 - 0.35 * (9 - i*i))}l5 -6l5 6l-5 6Z`, 'fill="#3a4b58"');
  s += cut('M-77 4C-40 -5 40 -5 77 4M-75 18C-40 10 40 10 75 18', 1.1);
  s += edged('M-72 24C-40 17 40 17 72 24L68 34C36 28 -36 28 -68 34Z');
  for (let i = -6; i <= 6; i++) s += circ(i * 10, 26 + i * i * 0.13, 2, 'fill="#3a4b58"');
  s += circ(0, -74, 9, PLATE) + cut('M-9 -74H9', 1.1) + plate('M-2.5 -96H2.5V-90H9V-85H2.5V-80H-2.5V-85H-9V-90H-2.5Z');
  return group(s, `transform="translate(0 ${y}) scale(${k})"`);
}
/* A knight from the waist up, on the left, looking right towards the middle. */
function knight() {
  let s = '';
  // breastplate and waist lames
  s += edged('M-188 -96C-160 -108 -120 -104 -104 -84C-92 -62 -92 -30 -108 4L-118 40L-184 42C-192 8 -204 -30 -200 -60C-200 -76 -196 -90 -188 -96Z');
  s += shade('M-188 -96C-196 -76 -204 -56 -200 -30C-196 0 -186 20 -184 42L-158 42C-170 4 -180 -46 -160 -100Z');
  s += shade('M-122 -92C-104 -70 -98 -34 -110 2L-118 40L-132 40C-118 -4 -114 -50 -122 -92Z', 'hatch2');
  s += cut('M-132 -100C-112 -66 -112 -28 -128 36M-178 -84C-158 -70 -128 -70 -106 -76', 1.6);
  for (let i = 0; i < 4; i++) s += edged(`M-190 ${42 + i*17}C-164 ${50 + i*17} -136 ${50 + i*17} -112 ${40 + i*17}L-110 ${56 + i*17}C-134 ${66 + i*17} -166 ${66 + i*17} -192 ${58 + i*17}Z`);
  // gorget
  for (let i = 0; i < 3; i++) s += edged(`M${-176 - i*7} ${-116 + i*11}C${-158 - i*4} ${-102 + i*11} ${-134 + i*2} ${-102 + i*11} ${-116 + i*5} ${-118 + i*11}L${-112 + i*5} ${-108 + i*11}C${-134 + i*2} ${-90 + i*11} ${-160 - i*4} ${-90 + i*11} ${-180 - i*7} ${-106 + i*11}Z`);
  // helmet: skull, visor snout, sight and breaths
  s += edged('M-180 -118C-192 -160 -176 -206 -140 -210C-110 -212 -92 -190 -92 -162L-68 -146C-72 -132 -88 -116 -112 -112C-136 -106 -166 -108 -180 -118Z', 1.8);
  s += shade('M-180 -118C-192 -160 -176 -206 -140 -210C-162 -194 -172 -160 -160 -116Z') + shade('M-168 -120C-140 -130 -112 -130 -78 -138C-84 -122 -96 -114 -112 -112C-136 -106 -154 -108 -168 -120Z', 'hatch2');
  s += cut('M-170 -184C-156 -200 -130 -206 -112 -196', 1.2) + cut('M-150 -209C-118 -200 -104 -184 -100 -166M-176 -150C-156 -160 -132 -164 -94 -160M-168 -120C-140 -130 -112 -130 -78 -138', 1.4);
  s += cut('M-116 -158L-78 -148', 3.6);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4 - i; j++) s += circ(-106 + j*7 + i*4, -136 + i*7, 1.7, 'fill="#3a4b58"');
  s += circ(-148, -150, 4.5, `${CUT} stroke-width="1.6"`);
  // pauldron, arm lames, couter and vambrace
  s += edged('M-190 -92C-222 -92 -240 -66 -236 -34C-218 -44 -196 -44 -176 -38C-166 -60 -170 -82 -190 -92Z');
  s += shade('M-190 -92C-222 -92 -240 -66 -236 -34C-228 -40 -218 -42 -208 -42C-212 -64 -204 -84 -190 -92Z');
  s += cut('M-232 -52C-214 -62 -192 -62 -172 -54M-224 -70C-208 -80 -192 -80 -176 -72', 1.3);
  for (let i = 0; i < 6; i++) s += edged(`M${-236 + i*1.5} ${-34 + i*13}C${-220 + i} ${-44 + i*13} ${-196 + i} ${-42 + i*13} ${-184 + i} ${-36 + i*13}L${-182 + i} ${-24 + i*13}C${-200} ${-30 + i*13} ${-218} ${-30 + i*13} ${-234 + i*1.5} ${-22 + i*13}Z`, 1.3);
  s += rosette(-204, 56, 17, 6);
  s += edged('M-214 66C-196 74 -170 62 -132 26L-120 42C-150 82 -186 98 -214 88Z');
  s += cut('M-204 78C-180 76 -156 60 -132 36', 1.3);
  s += edged('M-134 24C-126 12 -112 10 -106 18C-98 26 -104 40 -114 44L-124 40Z');
  s += cut('M-124 20l12 16M-116 16l10 14', 1);
  return s;
}
/* Mantling: the cloth that pours from behind the supporters. Left side; mirror for the right. */
function mantle(y = 0) {
  return group(
    acanthus([[-150, 96], [-232, 130], [-288, 60], [-252, -4]], 20, -1, 5) +
    acanthus([[-120, 140], [-190, 196], [-288, 204], [-330, 128]], 22, -1, 5) +
    acanthus([[-58, 196], [-108, 272], [-206, 300], [-268, 252]], 19, -1, 4) +
    volute(-336, 118, 24, -1, 1) + volute(-274, 250, 20, 1, 0) + volute(-256, -14, 17, -1, 2),
    `transform="translate(0 ${y})"`);
}
/* A rampant lion on the left, rearing towards the middle. */
function lion() {
  const rnd = rng(7);
  let s = '';
  const limb = (c, w0, w1) => edged(taper(c, (t) => w0 + (w1 - w0) * t), 1.7) + shade(half(c, (t) => w0 + (w1 - w0) * t, -1));
  const paw = (x, y, deg) => group(
    edged('M-9 -9C3 -14 15 -8 15 0C15 8 3 14 -9 9Z') + [-8, 0, 8].map((dy) => plate(`M13 ${dy - 3}C22 ${dy - 4} 27 ${dy} 26 ${dy + 7}C22 ${dy + 2} 18 ${dy + 2} 13 ${dy + 3}Z`)).join('') + cut('M3 -5h10M3 3h10', 1),
    `transform="translate(${x} ${y}) rotate(${deg})"`);
  // tail, up behind
  const tail = [[-258, 128], [-372, 134], [-372, -20], [-296, -52]];
  s += limb(tail, 17, 8) + cut(curve(tail), 1);
  for (let i = 0; i < 6; i++) s += leaf([[-298, -50], [-300 + i*5, -88 + i*3], [-276 + i*7, -102 + i*9], [-252 + i*4, -94 + i*13]], 11 - i * 0.6, i % 2 === 0);
  // hind legs
  s += limb([[-240, 118], [-188, 132], [-222, 186], [-176, 214]], 44, 16) + paw(-172, 216, 18);
  s += limb([[-262, 128], [-288, 188], [-232, 204], [-254, 262]], 42, 15) + paw(-252, 266, 62);
  // body
  const body = [[-266, 140], [-278, 70], [-214, 76], [-188, -6]];
  const girth = (t) => 54 + 34 * Math.sin(Math.PI * t * 0.85);
  s += edged(taper(body, girth), 1.8) + shade(half(body, girth, -1));
  s += cut('M-262 118C-236 96 -212 76 -204 42M-250 134C-226 114 -196 88 -186 46M-236 144C-214 128 -188 104 -178 74M-258 90C-250 76 -236 66 -226 54', 1.3);
  // forelegs, reaching in
  s += limb([[-190, 34], [-146, 60], [-138, 18], [-96, 12]], 34, 13) + paw(-92, 12, -4);
  s += limb([[-206, -4], [-154, -2], [-160, -70], [-112, -92]], 32, 12) + paw(-108, -95, -30);
  // mane: ragged locks streaming back from the head
  for (let i = 0; i < 46; i++) {
    const a = 70 + rnd() * 230, r0 = 12 + rnd() * 26, r1 = r0 + 30 + rnd() * 26;
    const p0 = polar(r0, a, -180, -42), p3 = polar(r1, a + 26, -184, -34);
    s += leaf([p0, polar((r0 + r1) / 2, a - 8, -180, -42), polar(r1 + 8, a + 6, -182, -38), p3], 10 + rnd() * 7, i % 3 === 0);
  }
  // head: brow, muzzle, open jaws, tongue, ear
  s += edged('M-204 -76C-184 -94 -156 -90 -144 -72L-132 -68C-124 -62 -124 -52 -132 -48L-150 -46L-156 -40L-136 -29C-134 -18 -144 -13 -154 -15C-172 -14 -192 -22 -200 -40Z', 1.8);
  s += path('M-133 -68l10 4l-7 8Z', 'fill="#3a4b58"') + [0, 1, 2].map((i) => circ(-140 + i * 3, -54 + i * 2, 1, 'fill="#3a4b58"')).join('');
  s += plate('M-146 -37C-128 -40 -118 -30 -108 -36C-112 -20 -130 -20 -142 -29Z');
  s += cut('M-150 -46l4 7l4 -7l5 6M-170 -73C-162 -80 -152 -78 -147 -69', 1.3) + circ(-161, -66, 4, 'fill="#3a4b58"');
  s += edged('M-194 -80C-198 -98 -188 -104 -176 -102C-178 -92 -174 -86 -168 -84Z');
  s += volute(-196, -44, 13, 1, 0) + volute(-204, -14, 12, -1, 2) + volute(-182, -6, 10, 1, 3);
  for (let i = 0; i < 6; i++) { const q = polar(46, 105 + i * 33, -180, -40); s += volute(q[0], q[1], 9 + (i % 2) * 3, i % 2 ? 1 : -1, i); }
  return s;
}
function shield(y, k, fields = true, dim = false) {
  const d = 'M-92 -96C-62 -84 -30 -100 0 -92C30 -100 62 -84 92 -96C78 -66 98 -34 88 16C78 68 38 96 0 114C-38 96 -78 68 -88 16C-98 -34 -78 -66 -92 -96Z';
  let s = dim ? path(d, 'fill="#dbe8f1" fill-opacity=".22" stroke="#dbe8f1" stroke-width="3"') + shade(d, 'hatch2') : edged(d, 2);
  if (fields) {
    let inner = '';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) inner += path(`M${i*18 - 90} ${j*18 - 90}h18v18h-18Z`, 'fill="#3a4b58" opacity=".75"');
    for (let i = -6; i < 12; i++) inner += cut(`M${-90 + i*16} 118L${-4 + i*16} 4`, 6);
    s += `<clipPath id="shieldclip"><path d="${d}"/></clipPath>` + group(inner, 'clip-path="url(#shieldclip)"');
    s += cut('M-88 4H90M0 -90V112', 2.4);
  }
  if (!fields && !dim) s += shade('M92 -96C78 -66 98 -34 88 16C78 68 38 96 0 114C34 80 58 40 60 -10C62 -46 54 -70 58 -90Z') + shade('M-92 -96C-62 -84 -30 -100 0 -92C30 -100 62 -84 92 -96L88 -74C40 -62 -40 -62 -88 -74Z', 'hatch2');
  s += path(d, `${CUT} stroke-width="3" transform="scale(.9)"`);
  return group(s, `transform="translate(0 ${y}) scale(${k})"`);
}
function ovalFrame(rx, ry) {
  let s = `<ellipse rx="${rx + 13}" ry="${ry + 13}" fill="none" stroke="#dbe8f1" stroke-width="3"/>` +
          `<ellipse rx="${rx}" ry="${ry}" fill="none" stroke="#dbe8f1" stroke-width="14"/>`;
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; s += circ(Math.cos(a) * rx, Math.sin(a) * ry, 2.4, 'fill="#3a4b58"'); }
  return s;
}
function laurel(r) {
  let s = '';
  for (let i = 0; i < 17; i++) {
    const a = 102 + i * 8.6, p = polar(r, a);
    s += feather(p[0], p[1], a + 58, 40 - i * 0.6, 9) + feather(p[0], p[1], a + 124, 34 - i * 0.5, 8);
  }
  return mirrored(s + path(`M${pt(polar(r, 96))}A${r} ${r} 0 0 1 ${pt(polar(r, 252))}`, 'fill="none" stroke="#dbe8f1" stroke-width="4"'));
}
function pillar() {
  let s = '';
  s += edged('M-276 -132H-194V-116H-204V-106H-266V-116H-276Z');
  s += volute(-268, -108, 17, 1, -1.6) + volute(-202, -108, 17, -1, 4.7);
  s += edged('M-262 -96H-208L-204 156H-266Z', 1.8);
  s += shade('M-262 -96H-244L-246 156H-266Z');
  for (let x = -254; x <= -214; x += 10) s += cut(`M${x} -92L${f(x + (x + 235) * 0.08)} 150`, 3);
  s += edged('M-270 156H-200V170H-270Z') + edged('M-280 170H-190L-186 192H-284Z') + edged('M-292 192H-178V206H-292Z');
  return s;
}
function banner(y) {
  return group(
    edged('M-190 -8C-120 -34 -60 14 0 4C60 14 120 -34 190 -8L176 26C112 2 62 50 0 38C-62 50 -112 2 -176 26Z', 1.8) +
    mirrored(edged('M-190 -8L-236 -26L-216 2L-240 26L-176 26Z')) + cut('M-174 6C-116 -16 -60 30 0 20C60 30 116 -16 174 6', 1.2),
    `transform="translate(0 ${y})"`);
}
function book(y, k) {
  let s = edged('M-96 -34C-66 -52 -26 -46 0 -28C26 -46 66 -52 96 -34V44C66 28 28 32 0 52C-28 32 -66 28 -96 44Z', 2) + cut('M0 -28V52', 2.4);
  for (let i = 0; i < 5; i++) s += mirrored(cut(`M-84 ${-26 + i*13}C-60 ${-38 + i*13} -34 ${-34 + i*13} -12 ${-22 + i*13}`, 1.3));
  return group(s, `transform="translate(0 ${y}) scale(${k})"`);
}
function sword() {
  return group(
    edged('M-19 -92H19L17 278L0 316L-17 278Z', 2) + cut('M0 -86V300', 2) + cut('M9 -86V270', 1) +
    edged('M-78 -104C-52 -92 -30 -98 0 -96C30 -98 52 -92 78 -104L74 -88C50 -76 30 -82 0 -80C-30 -82 -50 -76 -74 -88Z', 1.8) +
    volute(-80, -92, 13, -1, -1.4) + volute(80, -92, 13, 1, 4.5) +
    edged('M-8 -152H8V-104H-8Z') + cut('M-8 -144l16 8M-8 -132l16 8M-8 -120l16 8', 1.4) + rosette(0, -164, 14, 6));
}
function crystals(y) {
  const shard = (x, yy, w, h, deg) => group(
    edged(`M0 ${-h}L${w} ${-h*.62}L${w*.8} ${h*.28}L0 ${h*.42}L${-w*.8} ${h*.28}L${-w} ${-h*.62}Z`, 1.6) +
    cut(`M0 ${-h}V${h*.42}M${-w} ${-h*.62}L0 ${-h*.45}L${w} ${-h*.62}`, 1.2), `transform="translate(${x} ${yy}) rotate(${deg})"`);
  return group(shard(-34, 14, 13, 46, -28) + shard(34, 14, 13, 46, 28) + shard(0, 0, 19, 74, 0), `transform="translate(0 ${y})"`);
}
function aperture(y, r) {
  let s = circ(0, 0, r, PLATE) + circ(0, 0, r * 0.86, `${CUT} stroke-width="2"`);
  for (let i = 0; i < 8; i++) s += cut(`M${pt(polar(r * 0.34, i * 45))}L${pt(polar(r * 0.86, i * 45 + 62))}`, 2.4);
  s += circ(0, 0, r * 0.34, `${CUT} stroke-width="2"`);
  return group(s, `transform="translate(0 ${y})"`);
}
function rays(y, r0, r1, n) {
  let s = '';
  for (let i = 0; i < n; i++) { const a = i * 360 / n, long = i % 2 ? r1 * 0.72 : r1; s += plate(`M${pt(polar(r0, a - 2.4))}L${pt(polar(long, a))}L${pt(polar(r0, a + 2.4))}Z`); }
  return group(s, `transform="translate(0 ${y})"`);
}
function eyeDevice(y) {
  return group(
    edged('M-64 0C-36 -36 36 -36 64 0C36 36 -36 36 -64 0Z', 2) + circ(0, 0, 21, 'fill="#3a4b58"') + circ(0, 0, 13, PLATE) + circ(0, 0, 6, 'fill="#3a4b58"') +
    cut('M-52 -2C-30 -26 30 -26 52 -2', 1.3), `transform="translate(0 ${y})"`);
}
function cartouche(y) {
  return group(mirrored(
    acanthus([[-2, 40], [-52, 46], [-92, 14], [-70, -22]], 12, -1, 3) + volute(-64, -26, 18, -1, 1.4)) +
    rosette(0, 40, 19, 10) + plate('M-7 62L0 92L7 62Z'), `transform="translate(0 ${y})"`);
}

const CRESTS = {
  /* two knights, a crown, an oval medallion and a quartered shield */
  knights: () => shield(176, 0.96) + mirrored(mantle() + knight()) + ovalFrame(94, 112) + crown(-178, 1.16) +
    mirrored(acanthus([[-48, -124], [-92, -124], [-92, -76], [-66, -62]], 11, 1, 3)) + fleurArc() + cartouche(268),
  /* two rampant lions, a sword, spread wings and a crown */
  lions: () => mirrored(wing()) + shield(36, 1.45, false, true) + sword() + mirrored(mantle(30) + lion()) + crown(-182, 1.22) +
    mirrored(rosette(-96, 228, 17) + rosette(-66, 278, 14) + rosette(-132, 270, 11)) + crystals(-108),
  /* the eye in glory, wings, an aperture */
  seer: () => rays(20, 150, 318, 48) + mirrored(wing()) + mirrored(mantle(14)) + shield(58, 1.3, false, true) + laurel(128) +
    group(eyeDevice(0), 'transform="scale(1.75)"') + crown(-190, 1.02) + aperture(190, 58) + mirrored(acanthus([[-30, 250], [-88, 300], [-150, 292], [-178, 244]], 13, -1, 3)) + cartouche(262),
  /* two pillars, a laurel, a book and a banner */
  pillars: () => mirrored(mantle(10)) + mirrored(pillar()) + laurel(150) + shield(8, 1.2, false) + book(-30, 0.95) + crown(-186, 1.12) +
    banner(214) + fleurArc(352, 6) + cartouche(266),
};

/* ───────────────────────── 4. Backdrop: frame, engraving, astrolabe lines ───────────────────────── */
function backdrop() {
  let s = '';
  // guilloche: woven rings, like a banknote, only in the corners
  for (let i = 0; i < 17; i++) {
    const pts = [], r = 462 + i * 8;
    for (let a = 0; a <= 720; a++) { const t = a / 2, rr = r + 5 * Math.sin((t * 36 + i * 74) * Math.PI / 180); pts.push(polar(rr, t)); }
    s += path(poly(pts), 'fill="none" stroke="#c4d9ea" stroke-width=".55" opacity=".085"');
  }
  // rim of the great circle
  [[446, 2.2, .2], [437, .8, .16], [455, .8, .14], [398, .7, .09]].forEach(([r, w, o]) => { s += circ(0, 0, r, `fill="none" stroke="#dbe8f4" stroke-width="${w}" opacity="${o}"`); });
  // construction lines
  let lines = '';
  for (let a = 0; a < 360; a += 30) lines += `M${pt(polar(150, a))}L${pt(polar(437, a))}`;
  lines += poly([-90, 30, 150].map((a) => polar(437, a))) + poly([90, 210, 330].map((a) => polar(437, a)));
  s += path(lines, 'fill="none" stroke="#dbe8f4" stroke-width=".6" opacity=".07"');
  s += circ(0, 0, 250, 'fill="none" stroke="#dbe8f4" stroke-width=".6" opacity=".07"');
  // corner seals
  for (const [x, y] of [[-422, -262], [422, -262], [-422, 262], [422, 262]]) {
    let seal = circ(0, 0, 40, 'fill="none" stroke="#cfe2f2" stroke-width="1"') + circ(0, 0, 33, 'fill="#cfe2f2" fill-opacity=".12" stroke="#cfe2f2" stroke-width=".6"');
    seal += path('M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z', 'fill="#cfe2f2"') + circ(0, 0, 5, 'fill="#1c2831"');
    s += group(seal, `transform="translate(${x} ${y})" opacity=".13"`);
  }
  return s;
}

/* ───────────────────────── Files ───────────────────────── */
const hatching = (id, size, angle, width) =>
  `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><path d="M1 0V${size}" stroke="#3a4b58" stroke-width="${width}"/></pattern>`;
const file = (x, y, w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">` +
  `<defs>${hatching('hatch', 4.2, 42, 1.15)}${hatching('hatch2', 3.6, -34, 0.85)}</defs>${body}</svg>\n`;

const OUT = new URL('../public/assets/images/crests/', import.meta.url);
mkdirSync(OUT, { recursive: true });
// These boxes are repeated in components/ascension/AscensionGrid.tsx.
writeFileSync(new URL('frame.svg', OUT), file(-720, -520, 1440, 1040, backdrop()));
for (const [name, draw] of Object.entries(CRESTS)) writeFileSync(new URL(`${name}.svg`, OUT), file(-480, -380, 960, 760, draw()));
