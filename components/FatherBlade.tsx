import { useId } from 'react';
import { armProps, type ArmHandlers } from './ArmLabel';
import { ARM_GLYPHS } from './RoyalArms';

/**
 * The Sword of the Father driven into the earth at the centre of the graveyard: the one arm that still glows.
 * The same drawing as the orbit (RoyalArms.tsx), turned tip-down so only its hilt, guard and a little blade stand
 * clear of the ground. A pale light breathes from the guard, a glint sits on the pommel, and the contact rays and
 * rising motes in Contact.tsx start from that glint. Like every weapon in the graveyard it is a link (ArmLabel.tsx,
 * lib/armTargets.ts): hovered, it brightens and names what it stands for; clicked, it jumps there. Without `arms` it is scenery.
 *
 * Drawn in a 60 × 120 box. The ground line is y = 108 and the pommel's top is y = 8, so Contact.tsx can place the box
 * by its height alone: the ray origin is always at the same fraction of the scene.
 */
const Father = ARM_GLYPHS.father;

// glyph (tip-up, 100 tall, centred on x = 10) -> turned over and 1.7x; its tip ends 70 below the ground line
const PLACE = 'translate(30 178) scale(1.7) rotate(180) translate(-10 0)';
const SPARKLE = 'M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z';

export default function FatherBlade({ className = '', arms }: { className?: string; arms?: ArmHandlers }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const on = arms?.active === 'father';

  // The breathing lights (the halo, its light on the earth, the pommel's glint) are each an svg of their own over the same
  // 60 × 120 box, pulsed as a whole box on the GPU (globals.css: .blade-halo, .blade-glint; --o is the light's centre).
  // Animated inside the blade's own svg they made the browser repaint the whole blade, glow and all, every frame.
  const light = (o: string, cls: string, children: React.ReactNode, style?: React.CSSProperties) => (
    <span className={`${cls} pointer-events-none absolute inset-0`} style={{ ['--o' as string]: o }} aria-hidden="true">
      <svg viewBox="0 0 60 120" className="absolute inset-0 h-full w-full overflow-visible" style={style} focusable="false">
        {children}
      </svg>
    </span>
  );

  return (
    <span className={`relative block pointer-events-none ${className}`}>
      {/* its light on the earth, and the halo round the guard (gradients: the blade's svg, below) */}
      {light('50% 90.83%', 'blade-halo', <ellipse cx="30" cy="109" rx="60" ry="9" fill={`url(#${uid}-floor)`} />)}
      {light('50% 43.33%', 'blade-halo', <circle cx="30" cy="52" r="42" fill={`url(#${uid}-halo)`} />)}
    <svg
      viewBox="0 0 60 120"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      {...(arms ? {} : { 'aria-hidden': true })}
      focusable="false"
    >
      <defs>
        {/* steel lit from within: dim where it goes into the earth, white at the guard, pale again up the grip.
            Read in the glyph's own space (y 0 is the tip). */}
        <linearGradient id={`${uid}-steel`} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5f98ee" />
          <stop offset="0.38" stopColor="#8fb6f2" />
          <stop offset="0.62" stopColor="#e4f1ff" />
          <stop offset="0.76" stopColor="#ffffff" />
          <stop offset="1" stopColor="#bcd7f8" />
        </linearGradient>
        <radialGradient id={`${uid}-halo`}>
          <stop offset="0" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.7" />
          <stop offset="0.45" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.24" />
          <stop offset="1" style={{ stopColor: 'var(--glow)' }} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-floor`}>
          <stop offset="0" style={{ stopColor: 'var(--glow)' }} stopOpacity="0.5" />
          <stop offset="1" style={{ stopColor: 'var(--glow)' }} stopOpacity="0" />
        </radialGradient>
        {/* everything below the ragged ground line is buried */}
        <clipPath id={`${uid}-ground`}>
          <path d="M-40 -30H100V108L70 109.5L59 106.5L48 109L38 105.5L30 109L22 106L12 109.5L2 107L-40 108Z" />
        </clipPath>
      </defs>

      {/* hovered: a second, wider halo fades in */}
      <circle cx="30" cy="56" r="56" fill={`url(#${uid}-halo)`} style={{ opacity: on ? 0.8 : 0, transition: 'opacity .25s' }} />

      <g {...(arms ? armProps(arms, 'father') : {})}>

      <g clipPath={`url(#${uid}-ground)`}>
        <g style={{ filter: 'drop-shadow(0 0 3px var(--glow))' }}>
          <g transform={PLACE} fill={`url(#${uid}-steel)`} stroke="#c4ddff" strokeWidth="0.55" strokeLinejoin="round">
            <Father />
          </g>
        </g>
      </g>

      {/* earth heaved up where the blade went in, lit on its rim, with cracks and loose stones */}
      <path d="M6 110Q15 98 27 101.5L31 107L36 100.5Q47 97.5 56 110Q43 114.5 30 113.5Q17 114.5 6 110Z" fill="#2a2420" />
      <path d="M13 103Q20 99 27 101.5M36 100.5Q46 98 53 105" fill="none" stroke="var(--glow)" strokeOpacity="0.75" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M8 111L-4 113L-12 111.5M52 111L64 114L72 112M28 113L25 118" fill="none" stroke="#1c1714" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="11" cy="111" rx="4" ry="2.6" fill="#3a4658" />
      <ellipse cx="50" cy="111.5" rx="3.4" ry="2.3" fill="#3a4658" />
      <ellipse cx="21" cy="113" rx="2" ry="1.4" fill="#4a5668" />

      {/* the zone that takes the pointer: the whole of what shows, with a margin */}
      {arms && <rect x="0" y="4" width="60" height="110" fill="transparent" pointerEvents="all" />}
      </g>

    </svg>
      {/* the glint on the pommel, where the light leaves for the stars */}
      {light(
        '50% 4.17%',
        'blade-glint',
        <g transform="translate(30 5)">
          <path d={SPARKLE} fill="#ffffff" />
        </g>,
        { filter: 'drop-shadow(0 0 3px var(--glow))' },
      )}
    </span>
  );
}
