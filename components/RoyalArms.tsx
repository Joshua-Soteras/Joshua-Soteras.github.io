import type { ReactElement } from 'react';
import type { BladeShape } from '@/lib/armiger';
import SwordGlyph from './SwordGlyph';

/**
 * The thirteen Royal Arms (plus the plain sword, drawn in SwordGlyph.tsx, the same one the sword cursor uses, a plain spear and a joke MacBook Pro), each drawn tip-up (north) in a box 100 tall, centred on x = 10. Most are about 20
 * wide; the axe, shield, star and glaive reach out to either side. The silhouette takes the colour of the
 * parent <g> (the glowing gradient and stroke set in ArmigerDefs); the fine work (engraving, shine, dark grips)
 * is laid over it, and sits in `.arm-detail` groups (lite mode used to drop them; it keeps them now).
 *
 * They are original line drawings made after the weapons' in-game designs: a fan tribute, not the game's art.
 */

// the three kinds of fine work, all painted over the silhouette
const ENGRAVE = { fill: 'none', stroke: 'var(--background)', strokeOpacity: 0.55, strokeWidth: 0.55, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const SHINE = { fill: 'none', stroke: 'var(--blade-tip)', strokeOpacity: 0.9, strokeWidth: 0.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const DARK = { fill: 'var(--background)', fillOpacity: 0.8 } as const;
const SMOKE = { fill: 'var(--background)', fillOpacity: 0.42, stroke: 'none' } as const;
const GOLD = { fill: 'var(--blade-tip)', fillOpacity: 0.5, stroke: 'none' } as const;

const Engrave = ({ d }: { d: string }) => <path d={d} {...ENGRAVE} />;
const Shine = ({ d }: { d: string }) => <path d={d} {...SHINE} />;

/** `n` copies of a line at an even pitch, as one path: used for grip wraps, rings and saw teeth. */
const every = (n: number, from: number, pitch: number, f: (y: number, i: number) => string) =>
  Array.from({ length: n }, (_, i) => f(from + i * pitch, i)).join(' ');

/** Mirrors whatever is inside about the weapon's centre line (x = 10). */
const Mirror = ({ children }: { children: React.ReactNode }) => <g transform="translate(20 0) scale(-1 1)">{children}</g>;

// ─── 1. Sword of the Father ─────────────────────────────────────────────────────────────────────
// A long black blade with a silver inlay and a winged figure for a guard; a ribbed black grip and cup pommel.
const FATHER_BLADE = 'M10 0 L14.6 30 L16.6 69 L3.4 69 L5.4 30 Z';
function Father() {
  return (
    <>
      <path d={FATHER_BLADE} />
      <path d={FATHER_BLADE} {...SMOKE} />
      {/* the silver inlay, with its skull */}
      <path d="M10 48 L13.2 54.6 L12.8 69 L7.2 69 L6.8 54.6 Z" {...GOLD} />
      {/* winged guard: bolster, feathered wing on one side, a slim arm and quillon on the other */}
      <path d="M3.6 69.4 H16.4 L14.6 73.6 L10 81 L5.4 73.6 Z" />
      <path d="M5.6 75 C0.8 74.6 -3.4 70.4 -4.6 63.6 L-2.4 65 L-3.4 58.4 L-0.4 61.6 L-0.4 54.4 L2.4 60 L4.2 55.6 L5 64 L6.8 69.4 Z" />
      <path d="M14.2 73.2 C19.4 71.4 23.2 66.2 21.8 58.6" fill="none" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="21.8" cy="58.2" r="1.2" />
      <path d="M14.8 74.6 H23.4" fill="none" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="24" cy="74.6" r="1.3" />
      {/* a short grip: three black lobes between two collars, then the cup pommel */}
      <rect x="6.6" y="80.4" width="6.8" height="1.8" rx="0.8" />
      {[84.6, 88.4, 92.2].map((y) => (
        <ellipse key={y} cx="10" cy={y} rx="3" ry="2.1" {...DARK} />
      ))}
      <rect x="6.6" y="94" width="6.8" height="1.8" rx="0.8" />
      <path d="M7.4 95.8 H12.6 L13.4 97.8 L14.6 100 H5.4 L6.6 97.8 Z" />
      <g className="arm-detail">
        <Shine d="M10 5 V47" />
        <Engrave d="M7.6 42 L6.5 67 M12.4 42 L13.5 67" />
        <circle cx="10" cy="57.4" r="2" {...ENGRAVE} />
        <Engrave d="M9.1 57 v0.1 M10.9 57 v0.1 M9.2 59.2 H10.8 M10 61.6 V67 M7.8 63.8 H12.2" />
        <Shine d="M10 70.8 L12.6 73.8 L10 78 L7.4 73.8 Z" />
        <Engrave d="M-3.4 59 L4.6 67 M-0.2 56.4 L5.6 67.4 M1.8 61.6 L5.6 69" />
        <Shine d="M14.2 73.2 C19.4 71.4 23.2 66.2 21.8 58.6" />
        <Engrave d="M6.4 98.6 H13.6" />
      </g>
    </>
  );
}

// ─── 2. Greatsword of the Tall ──────────────────────────────────────────────────────────────────
// A broad slab with a saw edge of arrowhead teeth, a thin spine rod beside it, a filigree band down the
// middle, a banded collar with a feathered ornament, struts, and a long dark handle.
const TALL_TEETH = every(11, 9, 5, (y) => `L24.6 ${y + 0.8} L20 ${y + 2.8} L20 ${y + 5}`);
const TALL_BLADE = `M2 1 L20 6.5 L20 9 ${TALL_TEETH} L20 66 L2 66 Z`;
function Tall() {
  return (
    <>
      <path d={TALL_BLADE} />
      <path d={TALL_BLADE} {...SMOKE} fillOpacity={0.3} />
      <rect x="-1.6" y="3" width="2.2" height="63" rx="1" />
      {/* the collar, its struts and the feathered ornament */}
      <rect x="-3.4" y="66" width="26.8" height="6.4" rx="1.4" />
      <path d="M2.6 72.4 H17.4 L10 84 Z" />
      <path d="M-3.2 69.6 C-8 68.4 -11.6 64.4 -11.4 58.6 L-8.8 62 L-9 56 L-5.6 61 L-4.2 55.4 L-3.4 63.6 Z" />
      <rect x="8.4" y="83" width="3.2" height="10" {...DARK} />
      <path d="M7 93 H13 L14 96.4 L11.6 100 H8.4 L6 96.4 Z" />
      <g className="arm-detail">
        <Engrave d="M4.2 9 V64 M6.2 8 V64 M13.8 8 V64 M15.8 9 V64" />
        <path d="M8.4 9 V64 M11.6 9 V64" {...SHINE} />
        <Engrave d={every(9, 10, 6, (y) => `M8.4 ${y} L10 ${y + 3} L8.4 ${y + 6} M11.6 ${y} L10 ${y + 3} L11.6 ${y + 6}`)} />
        <Shine d="M2.4 3 V64" />
        <Engrave d="M-3.4 68.2 H23.4 M-3.4 70.4 H23.4 M10 72.4 V80 M6 72.4 L10 78 L14 72.4" />
        <Engrave d="M-8.2 60.4 L-4 66 M-5.2 58.2 L-3.8 65" />
        <Shine d="M8.4 86 H11.6 M8.4 89 H11.6 M8.4 92 H11.6" />
      </g>
    </>
  );
}

// ─── 3. Axe of the Conqueror ────────────────────────────────────────────────────────────────────
// A dark head of two blades, one a long swept horn and one a broad fan, round a silver winged hub, with a spike
// on top and a ringed shaft ending in a silver ferrule.
const AXE_HORN = 'M9 18 C0 14 -12 8 -26.5 1.5 C-14 14 -4 24 8 30 Z';
const AXE_FAN = 'M11 17 C20 8 35 5 44.5 14 C43 23 40 32 33.5 40.6 C26 47.6 10 51 -10 49.4 C0 45 6.4 40.4 9.4 33.4 Z';
function Axe() {
  return (
    <>
      <path d="M10 0 L12.8 17 H7.2 Z" />
      <path d={AXE_HORN} />
      <path d={AXE_FAN} />
      <path d={AXE_HORN} {...SMOKE} />
      <path d={AXE_FAN} {...SMOKE} />
      <path d="M10 13.6 L16.4 18.6 V29.4 L10 34.4 L3.6 29.4 V18.6 Z" />
      {/* the shaft: socket, bead, rings, ferrule */}
      <rect x="8.6" y="33" width="2.8" height="59" />
      <path d="M6.4 34 H13.6 L12.4 40.6 H7.6 Z" />
      <ellipse cx="10" cy="46" rx="3.4" ry="2.4" />
      <rect x="7" y="55" width="6" height="1.8" rx="0.8" />
      <rect x="7" y="68" width="6" height="1.8" rx="0.8" />
      <path d="M8.6 90 H11.4 L12.2 94 L10 100 L7.8 94 Z" />
      <g className="arm-detail">
        <Shine d="M10 2 L11 15 M-24 3.6 C-14 10 -6 18 6 27" />
        <Engrave d="M12.6 19 C22 12 34 10 41.6 16 M13.6 24 C22 18 33 17 40.4 22 M14.4 30 C22 26 31 25 38.2 29 M17 36.6 C23 33.6 29 33 34 34.6" />
        <Shine d="M-8 48.4 C2 44.6 7 40 10 34.4" />
        <circle cx="10" cy="24" r="3.4" {...SHINE} />
        <Shine d="M10 17 V31 M3.6 24 H16.4 M5.6 19.6 L14.4 28.4 M14.4 19.6 L5.6 28.4" />
        <Engrave d={every(10, 36, 5.2, (y) => `M8.9 ${y} L11.1 ${y + 2.6}`)} />
        <Shine d="M9.2 36.6 H10.8 M10 59 V92" />
      </g>
    </>
  );
}

// ─── 4. Shield of the Just ──────────────────────────────────────────────────────────────────────
// A tall kite with a horn flaring from each top corner, a broad rim, a medallion above a long inlaid
// panel, and a winged beak at the point.
const SHIELD =
  'M10 8 C6.5 4.5 2 1.5 -5 0 C-2 5 -2 9 -1 12 C-6 14 -8.5 22 -7.5 32 C-6.5 44 -3 56 -1.5 66 C-0.5 76 4 88 10 99.5 C16 88 20.5 76 21.5 66 C23 56 26.5 44 27.5 32 C28.5 22 26 14 21 12 C22 9 22 5 25 0 C18 1.5 13.5 4.5 10 8 Z';
function Shield() {
  return (
    <>
      <path d={SHIELD} />
      <circle cx="10" cy="20" r="5.4" {...DARK} />
      <path d="M10 71 C5.6 74.6 3.6 82 6.4 89.6 L10 96 L13.6 89.6 C16.4 82 14.4 74.6 10 71 Z" {...DARK} />
      <g className="arm-detail">
        <path d={SHIELD} transform="translate(10 52) scale(0.8 0.86) translate(-10 -52)" {...ENGRAVE} />
        <path d={SHIELD} transform="translate(10 52) scale(0.62 0.74) translate(-10 -52)" {...ENGRAVE} strokeOpacity={0.35} />
        <circle cx="10" cy="20" r="3.2" {...SHINE} />
        <circle cx="10" cy="20" r="5.4" {...SHINE} />
        <Shine d="M10 16.8 V23.2 M6.8 20 H13.2 M8 17.8 L12 22.2 M12 17.8 L8 22.2" />
        <Shine d="M10 14 C7 11.6 3.4 12.6 1.4 16.4 M10 14 C13 11.6 16.6 12.6 18.6 16.4" />
        <Shine d="M10 28 L14.6 46 L10 69 L5.4 46 Z" />
        <Engrave d="M10 30 V67 M7.6 40 L10 36 L12.4 40 M7.4 52 L10 47 L12.6 52" />
        <Shine d="M10 72 C7 76 6 82 8 88 M10 72 C13 76 14 82 12 88 M10 80 V94" />
        <Shine d="M-4 4 C-2 9 -4 12 -3 16 M24 4 C22 9 24 12 23 16" />
      </g>
    </>
  );
}

// ─── 5. Mace of the Fierce ──────────────────────────────────────────────────────────────────────
// A paddle head of four patterned tiers on a stepped black neck, a winged silver collar, and a long banded
// shaft ending in a spiked pommel.
function Mace() {
  return (
    <>
      {[1, 8.4, 15.8, 23.2].map((y) => (
        <rect key={y} x="0" y={y} width="20" height="6.6" rx="1" />
      ))}
      <path d="M3 30.4 H17 V33.6 H15 V37 H13 V40 H7 V37 H5 V33.6 H3 Z" {...DARK} />
      <path d="M10 41.4 C6 41.4 2 39 -1.4 33 C0.6 44 6 49.6 10 51.6 C14 49.6 19.4 44 21.4 33 C18 39 14 41.4 10 41.4 Z" />
      <path d="M10 39.6 L13.4 46 L10 52.4 L6.6 46 Z" />
      <rect x="8.6" y="51" width="2.8" height="39" {...DARK} />
      <rect x="7.2" y="54" width="5.6" height="1.8" rx="0.8" />
      <rect x="7.2" y="71" width="5.6" height="1.8" rx="0.8" />
      <rect x="7.2" y="86" width="5.6" height="1.8" rx="0.8" />
      <path d="M7.6 90 H12.4 L12.8 93.6 L10 100 L7.2 93.6 Z" />
      <g className="arm-detail">
        <Engrave
          d={every(4, 1, 7.4, (y) => `M1.4 ${y + 0.8} L18.6 ${y + 5.8} M18.6 ${y + 0.8} L1.4 ${y + 5.8} M10 ${y + 0.5} L15 ${y + 3.3} L10 ${y + 6.1} L5 ${y + 3.3} Z`)}
        />
        <Shine d="M1.6 2.6 H18.4 M1.6 10 H18.4 M1.6 17.4 H18.4 M1.6 24.8 H18.4" />
        <Engrave d="M10 42 V51 M-0.2 35 C1.6 42 5.4 46.4 9 48.4 M20.2 35 C18.4 42 14.6 46.4 11 48.4" />
        <Shine d="M10 42.6 L12.2 46 L10 49.4 L7.8 46 Z" />
        <Shine d={every(8, 58, 4, (y) => `M9 ${y} L11 ${y + 2}`)} />
        <Engrave d={every(7, 56, 4, (y) => `M9 ${y + 2} L11 ${y}`)} />
      </g>
    </>
  );
}

// ─── 6. Sword of the Wise ───────────────────────────────────────────────────────────────────────
// A slim silver needle of a blade with a mid-rib, a guard whose ends sweep up with a small fin rising from it,
// a ring collar, a ribbed black grip and a disc-and-ball pommel.
function Wise() {
  return (
    <>
      <path d="M10 0 L11.8 9 C12.8 20 13.4 40 13.8 56.4 H6.2 C6.6 40 7.2 20 8.2 9 Z" />
      <path d="M10 56.6 C7 56.6 3.4 57.4 -0.6 54.4 C0.4 60.4 4.6 63.8 7.6 64.2 V66.4 H12.4 V64.2 C15.4 63.8 19.6 60.4 20.6 54.4 C16.6 57.4 13 56.6 10 56.6 Z" />
      <path d="M3.4 58.4 C1.8 53.4 2.6 47.6 6.4 43.6 C6.2 49 7.4 53.6 8.4 58.2 Z" />
      <ellipse cx="10" cy="67.8" rx="4.6" ry="2" />
      <rect x="8" y="69.4" width="4" height="22" {...DARK} />
      <rect x="6.2" y="91" width="7.6" height="2.4" rx="1.2" />
      <circle cx="10" cy="97" r="3.1" />
      <g className="arm-detail">
        <Shine d="M10 7 V54" />
        <Engrave d="M8.6 13 L7.4 54 M11.4 13 L12.6 54" />
        <Engrave d="M1.6 55.8 C4.6 60 7.2 60.8 8.6 60.6 M18.4 55.8 C15.4 60 12.8 60.8 11.4 60.6" />
        <Shine d="M10 58.4 L12 61.4 L10 64.2 L8 61.4 Z M4.6 56.6 C5 51.4 6 48.6 6 46.4" />
        <Shine d={every(5, 72, 4, (y) => `M8.4 ${y} H11.6`)} />
        <Engrave d="M7.8 95.6 H12.2 M10 94 V100" />
      </g>
    </>
  );
}

// ─── 7. Blade of the Mystic ─────────────────────────────────────────────────────────────────────
// Somnus's blade: a long needle tip swelling into a broad leaf, a waist, and a spiky crown of a guard with a
// jewel, over a banded dark hilt and a crystal pommel.
function Mystic() {
  return (
    <>
      <path d="M10 0 L11.5 17 C12.4 25 16 35 16.8 43.6 C15.8 50 12.8 54 12.6 62 H7.4 C7.2 54 4.2 50 3.2 43.6 C4 35 7.6 25 8.5 17 Z" />
      <path d="M10 61.6 L14 63.6 L19.4 61.2 L23 65.4 L17.2 67.6 L14.2 72 L10 77.4 L5.8 72 L2.8 67.6 L-3 65.4 L0.6 61.2 L6 63.6 Z" />
      <rect x="8.2" y="76" width="3.6" height="18" {...DARK} />
      <rect x="6.6" y="80" width="6.8" height="1.8" rx="0.8" />
      <rect x="6.6" y="88" width="6.8" height="1.8" rx="0.8" />
      <path d="M10 92.6 L13.6 96.4 L10 100 L6.4 96.4 Z" />
      <g className="arm-detail">
        <Shine d="M10 6 V60" />
        <Engrave d="M10 20 L14.2 40 L10 58 L5.8 40 Z" />
        <Engrave d="M9.6 12 L8 40 L7.4 60 M10.4 12 L12 40 L12.6 60" />
        <Shine d="M10 64.4 L12.4 68 L10 72.6 L7.6 68 Z" />
        <Engrave d="M-1 64.4 L5 66.6 M21 64.4 L15 66.6 M4.4 62 L7.4 65.4 M15.6 62 L12.6 65.4" />
        <Shine d="M10 94.4 V98.6 M8.4 96.4 H11.6" />
      </g>
    </>
  );
}

// ─── 8. Katana of the Warrior ───────────────────────────────────────────────────────────────────
// A slim blade that curves to its tip, with a wavy temper line, a collar and oval guard, a handle wrapped in
// a diamond lattice, and an end cap.
const KATANA_BLADE = 'M16.6 0 L17.2 3.4 C15.8 14 14.8 30 14.5 46 C14.3 55 14.1 61 14 66 H6 C6 58 6.4 49 7.2 40 C8.2 24 11 10 16.6 0 Z';
function Katana() {
  return (
    <>
      <path d={KATANA_BLADE} />
      <rect x="5.6" y="66" width="8.8" height="3.4" rx="0.8" />
      <ellipse cx="10" cy="71.2" rx="7.4" ry="1.9" />
      <path d="M7.5 72.6 H12.5 L13 96.2 H7 Z" />
      <rect x="6.6" y="96" width="6.8" height="3.4" rx="1.2" />
      <g className="arm-detail">
        {/* the long ridge down the flat, and the wavy temper line along the cutting edge */}
        <Engrave d="M10.8 65 C10.8 55 11.2 45 12 37 C13.2 23 14.8 10 16.4 2" />
        <Shine d="M13.8 6 C12.8 14 12.6 22 12 28 C11.6 34 12.4 38 12 46 C11.8 54 12.2 60 12.2 64" />
        <Shine d="M8 62 C8 54 8.4 46 9 40 C10 28 11.8 16 14 8" />
        <Engrave d="M6.6 71.2 H13.4 M7.4 67.6 H12.6" />
        <Engrave d={every(5, 73, 4.6, (y) => `M7.6 ${y} L12.4 ${y + 4.6} M12.4 ${y} L7.6 ${y + 4.6}`)} />
        <Shine d="M7.8 97.6 H12.2" />
      </g>
    </>
  );
}

// ─── 9. Scepter of the Pious ────────────────────────────────────────────────────────────────────
// A needle point over a banded gold orb, a goblet neck, a silver blossom of leaves, then turned balusters
// along a slim rod, and a small finial.
function Scepter() {
  return (
    <>
      <path d="M10 0 L11.4 9 H8.6 Z" />
      <ellipse cx="10" cy="17" rx="6.2" ry="8" />
      <path d="M6.6 24.4 H13.4 L12.2 28.6 L13.4 31.6 H6.6 L7.8 28.6 Z" />
      <path d="M10 30 C6 31.4 2.6 28.6 -3.6 23.6 C-1 31.6 3.4 36.4 8.4 36.4 C6.6 39.8 5 43 5.6 47 C8 44 9.6 41.6 10 39 C10.4 41.6 12 44 14.4 47 C15 43 13.4 39.8 11.6 36.4 C16.6 36.4 21 31.6 23.6 23.6 C17.4 28.6 14 31.4 10 30 Z" />
      <rect x="9.2" y="36" width="1.6" height="58" />
      {[52, 68, 82].map((y, i) => (
        <path key={y} d={`M10 ${y - 5} C${i === 1 ? 15.6 : 14} ${y - 3} ${i === 1 ? 15.6 : 14} ${y + 3} 10 ${y + 5} C${i === 1 ? 4.4 : 6} ${y + 3} ${i === 1 ? 4.4 : 6} ${y - 3} 10 ${y - 5} Z`} />
      ))}
      <rect x="7" y="44.6" width="6" height="2.2" rx="1" />
      <rect x="7.6" y="60" width="4.8" height="2" rx="1" />
      <rect x="7.6" y="74.4" width="4.8" height="2" rx="1" />
      <circle cx="10" cy="93" r="2.4" />
      <path d="M10 95 L11.2 100 H8.8 Z" />
      <g className="arm-detail">
        <path d="M4 12.4 C8 14.4 12 14.4 16 12.4 M3.8 17 C8 19 12 19 16.2 17 M4.2 21.6 C8 23.4 12 23.4 15.8 21.6" {...ENGRAVE} strokeOpacity={0.7} />
        <path d="M5.4 10.6 L5.4 22.6 M14.6 10.6 L14.6 22.6" {...GOLD} strokeWidth={0} />
        <Shine d="M8.4 12 C7 15 7 19 8.4 22" />
        <Engrave d="M10 31.6 L5 27 M10 31.6 L15 27 M10 33 L10 42.6 M10 31.6 C4 31 0.4 28 -1.6 24.4 M10 31.6 C16 31 19.6 28 21.6 24.4" />
        <Shine d="M10 41 L10 94" />
        <Engrave d="M10 47 V50 M10 56 V64 M10 72 V78 M10 86 V90" />
      </g>
    </>
  );
}

// ─── 10. Star of the Rogue ──────────────────────────────────────────────────────────────────────
// A great four-point shuriken in one turning direction: each arm a swept fin with a crescent cut, carried on a
// beaded rod from a ringed hub with a jewel at its heart. Drawn once and turned three times.
function StarArm() {
  return (
    <>
      <path d="M10 2 C13.4 16 20 30 32 40 L26 42.6 C19 40.4 13.6 38 10.4 36 Z" />
      <path d="M8.8 36 H11.2 V43.6 H8.8 Z" />
      <ellipse cx="10" cy="39.6" rx="2.6" ry="1.7" />
      <g className="arm-detail">
        <path d="M13.2 18 C15.6 25 20.6 31.6 26.6 35.6 C20.4 34.4 16.2 31 14.4 25.4 C13.6 23 13.2 20.6 13.2 18 Z" {...DARK} />
        <Shine d="M10.6 5 C13 17 18.6 28.6 29 38.6" />
        <Engrave d="M9.4 9 V34 M12 32 L24.6 40.2" />
      </g>
    </>
  );
}
function Star() {
  return (
    <>
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a} 10 50) translate(0 8)`}>
          <StarArm />
        </g>
      ))}
      <circle cx="10" cy="50" r="6.4" />
      <circle cx="10" cy="50" r="3.4" {...DARK} />
      <circle cx="10" cy="50" r="2" fill="var(--blade-tip)" stroke="none" />
      <g className="arm-detail">
        <circle cx="10" cy="50" r="6.4" {...ENGRAVE} />
        <path d="M10 43.6 V46.6 M10 53.4 V56.4 M3.6 50 H6.6 M13.4 50 H16.4" {...SHINE} />
      </g>
    </>
  );
}

// ─── 11. Swords of the Wanderer ─────────────────────────────────────────────────────────────────
// The pair joined end to end into one double-bladed glaive: a curved blade at each end, a feathered fin
// either side of each, and a wrapped, ringed grip between.
function WandererEnd() {
  return (
    <>
      <path d="M10 0 C4.6 7.4 0.8 16 2.4 26.4 C3 29.6 5.2 31.2 7 32.4 H15 C15.8 28 16.4 20 15.2 14 C14.2 8.4 12.2 3.6 10 0 Z" />
      <path d="M6.2 33 C0 31.6 -3 26 -2.6 18.6 C0.6 23 4 26.6 8.4 28 Z" />
      <path d="M13.8 33 C20 31.6 23 26 22.6 18.6 C19.4 23 16 26.6 11.6 28 Z" />
      <rect x="5.4" y="32.4" width="9.2" height="3.2" rx="1.2" />
      <g className="arm-detail">
        <Shine d="M9.4 4 C5.4 10 3.6 17 4.6 25" />
        <Engrave d="M10.4 6 C12.6 12 13.6 19 13 29 M7.4 14 C6.4 19 7 24 8.4 29" />
        <Engrave d="M-0.6 22.6 L5.6 29.6 M20.6 22.6 L14.4 29.6 M0.4 19.4 L3.6 24 M19.6 19.4 L16.4 24" />
      </g>
    </>
  );
}
function Wanderer() {
  return (
    <>
      <WandererEnd />
      <g transform="rotate(180 10 50)">
        <WandererEnd />
      </g>
      <rect x="8.6" y="35" width="2.8" height="30" {...DARK} />
      <rect x="6.6" y="43.6" width="6.8" height="2" rx="1" />
      <rect x="6.6" y="54.4" width="6.8" height="2" rx="1" />
      <g className="arm-detail">
        <Shine d={every(5, 38, 5.4, (y) => `M8.9 ${y} L11.1 ${y + 2.4}`)} />
        <Engrave d="M10 36 V64" />
      </g>
    </>
  );
}

// ─── 12. Bow of the Clever ──────────────────────────────────────────────────────────────────────
// A crossbow, bolt loaded and pointing north: two feathered wings for limbs, a bowstring, a long carved stock
// with a trigger, and a rounded butt.
function Bow() {
  return (
    <>
      <path d="M10 0 L12 9 H8 Z" />
      <rect x="9.3" y="8" width="1.4" height="56" />
      <path d="M7.4 16 H12.6 L13.8 58 L12.4 94 H7.6 L6.2 58 Z" />
      <circle cx="10" cy="13.6" r="3" />
      <path d="M8.6 25 C2 23.6 -7 19.6 -19 11 L-15.6 18.6 L-18.6 19.6 L-13 24.4 L-15.6 28 L-9 29.6 L-10 33.4 C-3 33.6 4 32 8.6 30 Z" />
      <Mirror>
        <path d="M8.6 25 C2 23.6 -7 19.6 -19 11 L-15.6 18.6 L-18.6 19.6 L-13 24.4 L-15.6 28 L-9 29.6 L-10 33.4 C-3 33.6 4 32 8.6 30 Z" />
      </Mirror>
      <path d="M12.6 60 C17 62 18.6 67 16.2 71.4 L14.4 70 C15.8 67 15 64.4 12.8 63.2 Z" />
      <path d="M7.2 92 H12.8 C14.6 95.4 12.4 99.6 10 100 C7.6 99.6 5.4 95.4 7.2 92 Z" />
      <g className="arm-detail">
        <Shine d="M-17 13.6 C-8 20 0 24.4 8.4 26.2 M37 13.6 C28 20 20 24.4 11.6 26.2" />
        <path d="M-17.6 18.4 L-11 24 M-14.8 27 L-8 30 M37.6 18.4 L31 24 M34.8 27 L28 30" {...ENGRAVE} />
        <Shine d="M-17.4 12.6 L10 40 L37.4 12.6" />
        <Engrave d="M10 20 V90 M8.8 50 C9.8 54 9.8 58 8.8 62 M11.2 66 C10.2 70 10.2 74 11.2 78" />
        <path d={every(7, 22, 6.4, (y) => `M8.4 ${y} L11.6 ${y + 2.8}`)} {...ENGRAVE} />
      </g>
    </>
  );
}

// ─── 13. Trident of the Oracle ──────────────────────────────────────────────────────────────────
// Three prongs, the outer two sweeping up from a ringed collar, over a long slim shaft with a gold-wrapped
// grip and a dark cap.
function Trident() {
  return (
    <>
      <path d="M10 0 L13 11 L11.6 28 H8.4 L7 11 Z" />
      <path d="M10 31 C3.6 31 -0.6 25.6 -0.8 14 L-1 3.6 L1.6 12.4 C2.6 21.4 5.4 25 10 25.4 Z" />
      <Mirror>
        <path d="M10 31 C3.6 31 -0.6 25.6 -0.8 14 L-1 3.6 L1.6 12.4 C2.6 21.4 5.4 25 10 25.4 Z" />
      </Mirror>
      <ellipse cx="10" cy="31.6" rx="5.8" ry="2.2" />
      <circle cx="10" cy="36.4" r="2.6" />
      <rect x="9" y="38" width="2" height="56" />
      <rect x="7.4" y="46" width="5.2" height="16" rx="1.4" {...GOLD} stroke="var(--glow)" />
      <path d="M8.2 94 H11.8 L12.6 100 H7.4 Z" {...DARK} />
      <g className="arm-detail">
        <Shine d="M10 3 V26" />
        <Engrave d="M10 8 L11.2 12 M10 8 L8.8 12 M-0.2 8 C0.6 18 3 22 6 23.6 M20.2 8 C19.4 18 17 22 14 23.6" />
        <Shine d="M5 31.6 H15" />
        <Engrave d={every(5, 46.4, 3.4, (y) => `M7.6 ${y} L12.4 ${y + 2.6}`)} />
        <Shine d={every(4, 68, 6, (y) => `M9.4 ${y} H10.6`)} />
      </g>
    </>
  );
}

// ─── 15. The MacBook Pro (not a Royal Arm: a joke arm for a developer's portfolio) ──────────────────────────────
/** An apple with a bite out of its right side and a leaf, drawn in a 100 wide, 120 tall frame; scaled onto the lid below. */
const APPLE_BODY =
  'M50 34 C56 26 70 20 82 26 C88 29 92 33 94 38 A14 14 0 0 0 92 64 C96 72 92 86 84 98 C76 110 68 116 60 114 C56 113 54 111 50 111 C46 111 44 113 40 114 C32 116 24 110 16 98 C6 82 2 66 8 50 C12 38 24 28 36 28 C42 28 46 31 50 34 Z';
const APPLE_LEAF = 'M52 28 C52 16 62 6 76 4 C76 18 66 28 52 28 Z';

/** A closed laptop seen from above and the front: the lid with the logo, over the thin front edge of the case. Wider than tall. */
function Laptop() {
  return (
    <>
      {/* lid, then the case's front edge under it */}
      <path d="M-14 32.4 Q-14 29 -10.6 29 H30.6 Q34 29 34 32.4 V61 H-14 Z" />
      <path d="M-14 61 H34 L33 63.8 Q32.6 65 31.4 65 H-11.4 Q-12.6 65 -13 63.8 Z" />
      {/* the logo, set into the lid */}
      <g transform="translate(10 45) scale(0.135) translate(-50 -60)" fill="var(--background)" fillOpacity="0.88" stroke="none">
        <path d={APPLE_BODY} />
        <path d={APPLE_LEAF} />
      </g>
      <g className="arm-detail">
        <path d="M-14 61 H34 L33 63.8 Q32.6 65 31.4 65 H-11.4 Q-12.6 65 -13 63.8 Z" {...SMOKE} />
        <path d="M-12.6 33.6 Q-12.6 30.4 -9.6 30.4 H29.6 Q32.6 30.4 32.6 33.6" fill="none" stroke="var(--blade-tip)" strokeOpacity="0.8" strokeWidth="0.5" />
        <path d="M-3 59.8 L9 30.4 H15 L3 59.8 Z" fill="var(--blade-tip)" fillOpacity="0.14" stroke="none" />
        <Engrave d="M-12.8 59.4 H32.8 M6 62.2 Q10 63.6 14 62.2" />
      </g>
    </>
  );
}

// ─── 16. The plain spear (the other of the three shapes the orbit began with; a placeholder that keeps the two rings even) ──
/** A leaf-shaped head, a collar, a long shaft and a small foot. */
function Spear() {
  return (
    <>
      <path d="M10 0 L15.5 17 L10 24 L4.5 17 Z" />
      <path d="M6 24 H14 V26.5 H6 Z" />
      <path d="M9 26 H11 V100 H9 Z" />
      <path d="M8 96.5 H12 V100 H8 Z" />
      <g className="arm-detail">
        <Engrave d="M10 3.4 V21.4" />
        <Shine d="M10 5 L12.4 16" />
        <Engrave d={every(3, 36, 5, (y) => `M9.2 ${y} H10.8`)} />
      </g>
    </>
  );
}

export const ARM_GLYPHS: Record<BladeShape, () => ReactElement> = {
  sword: SwordGlyph,
  spear: Spear,
  laptop: Laptop,
  father: Father,
  tall: Tall,
  axe: Axe,
  shield: Shield,
  mace: Mace,
  wise: Wise,
  mystic: Mystic,
  katana: Katana,
  scepter: Scepter,
  star: Star,
  wanderer: Wanderer,
  bow: Bow,
  trident: Trident,
};

/** Display names, for labels and alt text. */
export const ARM_NAMES: Record<BladeShape, string> = {
  sword: 'Royal Arms sword',
  spear: 'Royal Arms spear',
  laptop: 'MacBook Pro',
  father: 'Sword of the Father',
  tall: 'Greatsword of the Tall',
  axe: 'Axe of the Conqueror',
  shield: 'Shield of the Just',
  mace: 'Mace of the Fierce',
  wise: 'Sword of the Wise',
  mystic: 'Blade of the Mystic',
  katana: 'Katana of the Warrior',
  scepter: 'Scepter of the Pious',
  star: 'Star of the Rogue',
  wanderer: 'Swords of the Wanderer',
  bow: 'Bow of the Clever',
  trident: 'Trident of the Oracle',
};
