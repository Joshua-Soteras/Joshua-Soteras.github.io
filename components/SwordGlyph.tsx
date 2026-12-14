/**
 * The Royal Arms sword, drawn tip-up in a 20×100 box. Shared by the orbiting Armiger blades
 * and the sword-shaped menu pointer so they can never drift apart. Colour comes from the
 * parent <g> (fill / stroke), so wrap it in one.
 */
export default function SwordGlyph() {
  return (
    <>
      {/* blade */}
      <path d="M10 0 L14 9 L14 60 L6 60 L6 9 Z" />
      {/* crossguard */}
      <path d="M1 60 H19 V65 H1 Z" />
      {/* grip + pommel */}
      <path d="M8.5 65 H11.5 V84 H8.5 Z" />
      <circle cx="10" cy="88" r="3.2" />
      {/* fuller */}
      <path d="M10 8 V56" fill="none" stroke="var(--background)" strokeOpacity="0.4" strokeWidth="0.8" />
    </>
  );
}
