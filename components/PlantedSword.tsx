import SwordGlyph from './SwordGlyph';

/**
 * A Royal Arms sword driven into the ground beside the campfire: the same blade as everywhere else,
 * turned tip-down, its point lost in the soil, lit warm on the side that faces the fire (the right).
 * Drawn in a 60×130 box whose ground line is y = 118. Purely scenery.
 */
// outermost turn leans the hilt a few degrees away from the flames; the ground line stays level
const PLACE = 'rotate(-8 30 118) translate(30 147) scale(1.15) rotate(180) translate(-10 0)';

export default function PlantedSword({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 130" className={`overflow-visible ${className}`} aria-hidden="true" focusable="false">
      <defs>
        {/* steel: firelit down one flank, moonlit down the other. Read in the glyph's own 20-wide
            space, which the half turn mirrors, so low x here is the side facing the fire. */}
        <linearGradient id="planted-steel" x1="0" y1="0" x2="20" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0.36" stopColor="#f3b978" />
          <stop offset="0.5" stopColor="#dbe7f8" />
          <stop offset="0.7" stopColor="#9bb8e4" />
        </linearGradient>
        {/* everything below the ragged ground line is buried */}
        <clipPath id="planted-ground">
          <path d="M-10 -10H70V117L44 119L37 115.5L30 119L23 115.5L16 119L-10 117Z" />
        </clipPath>
      </defs>

      {/* the sword's shadow and the fire's light on the earth around it */}
      <ellipse cx="27" cy="121" rx="27" ry="6" fill="#05080b" opacity="0.5" />
      <ellipse cx="38" cy="121" rx="22" ry="5" fill="var(--accent)" opacity="0.3" />

      <g clipPath="url(#planted-ground)">
        <g transform={PLACE} fill="url(#planted-steel)" stroke="#46597a" strokeWidth="0.7">
          <SwordGlyph />
        </g>
      </g>

      {/* earth heaved up where the blade went in, lit on the fire side, with cracks and loose stones */}
      <path d="M9 122Q16 112 26 114.5L31 118L36 114Q46 111 53 122Q42 125.5 30 124.5Q18 125.5 9 122Z" fill="#3a322d" />
      <path d="M36 114Q46 111 53 122" fill="none" stroke="#c07e45" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M13 122L4 124L-1 123M47 122L54 125L60 124M28 123L26 127" fill="none" stroke="#3a322d" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="14" cy="122" rx="4.5" ry="3" fill="#3a4658" />
      <ellipse cx="45" cy="122.5" rx="3.5" ry="2.5" fill="#3a4658" />
      <ellipse cx="23" cy="123" rx="2.2" ry="1.6" fill="#4a5668" />
    </svg>
  );
}
