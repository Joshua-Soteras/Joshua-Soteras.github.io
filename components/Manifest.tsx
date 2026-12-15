import type { CSSProperties } from 'react';

/**
 * Text that manifests. Every letter is its own span, animated purely in CSS (see "Manifest" in
 * globals.css), in the colours of the Royal Arms: white-hot like a blade tip, cooling through
 * crystal blue into the text's own colour. The real text is always in the page (no runes, so
 * nothing jitters and screen readers read it normally); the letters are only dressed up.
 *
 * Modes:
 *   pre       letters hidden, waiting to be summoned
 *   ignite    letters appear left to right, flaring in, then cooling to the text colour
 *   glint     the text stays put; a wave of light travels across it (for hovers)
 *   dissolve  letters fade out quickly (the old phrase leaving before a new one manifests)
 *   idle      plain text
 * `sweep` adds a blade of light that slashes across an `ignite`, the letters flaring in its wake.
 */
export type ManifestMode = 'pre' | 'ignite' | 'glint' | 'dissolve' | 'idle';

/** How long one letter takes to flare in, and the gap between neighbours (shrinks for long text). */
export const LETTER_MS = 800;
const MAX_STEP_MS = 38;
const STAGGER_BUDGET_MS = 1000; // a whole line should finish igniting within about a second

export const igniteStep = (len: number) => Math.max(6, Math.min(MAX_STEP_MS, STAGGER_BUDGET_MS / Math.max(1, len)));
const glintStep = (len: number) => Math.max(6, Math.min(22, 500 / Math.max(1, len)));

/** How long a line takes to finish manifesting: the stagger across it, plus the last letter's flare. */
export const igniteDuration = (len: number) => Math.round(len * igniteStep(len) + LETTER_MS);

const vars = (v: Record<string, string | number>) => v as CSSProperties;

export default function Manifest({
  text,
  mode = 'idle',
  sweep = false,
  delayMs = 0,
  className = '',
}: {
  text: string;
  mode?: ManifestMode;
  sweep?: boolean;
  /** Hold off this long before starting (used to start a second line as the first finishes). */
  delayMs?: number;
  className?: string;
}) {
  // Letters are numbered across the whole string, spaces included, so the stagger (and the blade)
  // keep a steady pace. Words are grouped so a line can only wrap between words.
  const words: { chars: { ch: string; i: number }[] }[] = [];
  let index = 0;
  for (const w of text.split(' ')) {
    const chars = [...w].map((ch) => ({ ch, i: index++ }));
    index++; // the space after the word
    words.push({ chars });
  }

  const step = igniteStep(text.length);
  const style = vars({
    '--n': text.length,
    '--step': `${step}ms`,
    '--gstep': `${glintStep(text.length)}ms`,
    '--dur': `${LETTER_MS}ms`,
    '--d': `${delayMs}ms`,
  });

  return (
    <span className={`mf mf-${mode} ${className}`} style={style}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, wi) => (
          <span key={wi}>
            <span className="mf-word">
              {w.chars.map(({ ch, i }) => (
                <span key={i} className="mf-letter" style={vars({ '--i': i })}>
                  {ch}
                </span>
              ))}
            </span>
            {wi < words.length - 1 ? ' ' : null}
          </span>
        ))}
      </span>
      {sweep && mode === 'ignite' && <span aria-hidden="true" className="mf-blade" />}
    </span>
  );
}
