/**
 * The look of FFXV's weapon menu, drawn fresh: the filigree that sits in the corners of its
 * windows, and the four-pointed mount around each equipped weapon. Colours and hover states live
 * in globals.css ("Arms window"); put `.arms-window` and `group` on the box that uses them.
 */

/** One corner's flourish, drawn for the top left in a 48×48 box; the others are mirror images. */
function Filigree({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`arms-corner ${className}`} aria-hidden="true" focusable="false">
      {/* the small square-within-a-square */}
      <path d="M9 9 H19 V19 H9 Z M11.5 11.5 H16.5 V16.5 H11.5 Z" fill="none" strokeWidth="0.8" />
      {/* scrolls running along both edges */}
      <path d="M3 3 C13 0 21 2 24 7 C26 11 22 14 19.5 12 C18 10.5 19 8 21.5 9" fill="none" strokeWidth="1.1" />
      <path d="M3 3 C0 13 2 21 7 24 C11 26 14 22 12 19.5 C10.5 18 8 19 9 21.5" fill="none" strokeWidth="1.1" />
      <path d="M21 4 C27 2 31 7 36 4.5 C39 3 42 3 46 3.5 M4 21 C2 27 7 31 4.5 36 C3 39 3 42 3.5 46" fill="none" strokeWidth="0.8" />
      {/* leaves and seeds */}
      <path
        className="arms-leaf"
        d="M3 3 C9 5 10.5 9 8.5 12 C6 10 3.5 7 3 3 Z M3 3 C5 9 9 10.5 12 8.5 C10 6 7 3.5 3 3 Z M24 4 C28 8 33 8 35 5 C31 5 28 3 24 4 Z M4 24 C8 28 8 33 5 35 C5 31 3 28 4 24 Z"
      />
      <path className="arms-leaf" d="M28 9 h.01 M9 28 h.01 M40 6.5 h.01 M6.5 40 h.01" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** The four corner flourishes of a window. */
export function WindowCorners() {
  return (
    <>
      <Filigree className="top-0 left-0" />
      <Filigree className="top-0 right-0 -scale-x-100" />
      <Filigree className="bottom-0 left-0 -scale-y-100" />
      <Filigree className="bottom-0 right-0 -scale-100" />
    </>
  );
}

// The mount's outline: one quarter (top tip to right tip), then turned three more times.
// Each row is a segment: M/L take one point, C takes two control points and an end.
const QUARTER: [string, number[]][] = [
  ['C', [3, -43, 6, -40, 11, -38]], // the flank of the tip
  ['L', [14, -32]],
  ['C', [13, -29, 15, -28, 18, -29]], // the notch
  ['L', [27, -27]],
  ['L', [29, -18]],
  ['C', [28, -15, 29, -13, 32, -14]],
  ['L', [38, -11]],
  ['C', [40, -6, 43, -3, 48, 0]],
];

const turn = (pts: number[], times: number): number[] =>
  times === 0 ? pts : turn(pts.map((_, i) => (i % 2 === 0 ? -pts[i + 1] : pts[i - 1])), times - 1);

const MOUNT =
  'M0 -48 ' +
  [0, 1, 2, 3].flatMap((q) => QUARTER.map(([cmd, pts]) => `${cmd}${turn(pts, q).join(' ')}`)).join(' ') +
  ' Z';

/** A weapon-slot mount with a dark round socket; `children` (an icon) sits in the socket. */
export function WeaponMount({ children, size = 64, className = '' }: { children: React.ReactNode; size?: number; className?: string }) {
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="-50 -50 100 100" className="arms-mount-svg absolute inset-0 w-full h-full" aria-hidden="true" focusable="false">
        <path d={MOUNT} className="arms-mount" />
        <path d={MOUNT} transform="scale(0.85)" className="arms-line" />
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a})`} className="arms-line">
            <path d="M0 -43 L3 -38 L0 -33 L-3 -38 Z M-2 -32 C-9 -32 -12 -37 -7 -38 M2 -32 C9 -32 12 -37 7 -38" />
            <circle cx="21" cy="-21" r="1.8" />
          </g>
        ))}
        <circle r="31" className="arms-line" />
        <circle r="27" className="arms-socket" />
      </svg>
      <span className="relative block w-[53%] h-[53%] overflow-hidden rounded-full">{children}</span>
      {/* the light that crosses the chosen weapon */}
      <span aria-hidden="true" className="arms-flare" />
    </span>
  );
}
