import SwordGlyph from './SwordGlyph';

/**
 * A sword and a spear crossed in an X: the brand mark in the nav. The sword is the same Royal Arms
 * blade as the cursor and the Armiger (see SwordGlyph); the spear is drawn to match it. Both are
 * tip-up in a 20×100 box, then scaled down and turned ±45° about the middle of the icon.
 * Colour comes from `currentColor`, so it follows the text colour like any other icon.
 */
export default function CrossedArms({ className }: { className?: string }) {
  const place = (deg: number, mid: number) =>
    `translate(12 12) rotate(${deg}) scale(0.29) translate(-10 ${-mid})`;

  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      {/* the spear, behind: leaf-shaped head, a long shaft, a small foot */}
      <g transform={place(-45, 50)}>
        <path d="M10 0 L14.6 15 L10 22 L5.4 15 Z" />
        <path d="M9.1 20 H10.9 V100 H9.1 Z" />
        <path d="M8 96.5 H12 V100 H8 Z" />
      </g>
      {/* the sword, in front */}
      <g transform={place(45, 45.5)}>
        <SwordGlyph />
      </g>
    </svg>
  );
}
