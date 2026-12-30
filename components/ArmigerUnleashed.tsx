'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CIRCLE_GEOMETRY, UNLEASH_EVENT, bladeRes, prefersReducedMotion, unleashedGeometry, useArmiger } from '@/lib/armiger';
import { play } from '@/lib/sfx';
import { ArmigerDefs, ArmigerLayer, OrbitHalos } from './Armiger';

// ↑ ↑ ↓ ↓ ← → ← → B A
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

/**
 * ARMIGER UNLEASHED: every Royal Arm at once, wheeling around the whole screen. Mount once.
 * Triggered by the Konami code or the terminal's `armiger unleashed`.
 */
export default function ArmigerUnleashed() {
  const [run, setRun] = useState<{ id: number; w: number; h: number } | null>(null);
  const runId = useRef(0);
  const back = useRef<(Element | null)[]>([]);
  const front = useRef<(Element | null)[]>([]);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let progress = 0;

    const unleash = () => {
      runId.current += 1;
      setRun({ id: runId.current, w: window.innerWidth, h: window.innerHeight });
      play('unleashed');
      clearTimeout(timer);
      timer = setTimeout(() => setRun(null), prefersReducedMotion() ? 2200 : 4300);
    };

    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === KONAMI[progress]) {
        progress += 1;
        if (progress === KONAMI.length) {
          progress = 0;
          unleash();
        }
      } else {
        progress = key === KONAMI[0] ? 1 : 0;
      }
    };

    window.addEventListener(UNLEASH_EVENT, unleash);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(UNLEASH_EVENT, unleash);
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
    };
  }, []);

  const geometry = useMemo(() => (run ? unleashedGeometry(run.w, run.h) : CIRCLE_GEOMETRY), [run]);
  useArmiger(run !== null, run?.id ?? 0, back, front, geometry);

  if (!run) return null;
  const viewBox = `0 0 ${run.w} ${run.h}`;
  const res = bladeRes(geometry.rings); // the blades get large here: rasterise them that large
  return (
    <div key={run.id} aria-hidden="true" className="fixed inset-0 z-[80] pointer-events-none overflow-hidden">
      <div className="unleash-vignette absolute inset-0" />
      <div className="unleash-flash absolute inset-0" />

      <ArmigerDefs uid={uid} />
      <ArmigerLayer uid={uid} layer={back} side="back" viewBox={viewBox} res={res}>
        <OrbitHalos g={geometry} side="back" castId={run.id} />
      </ArmigerLayer>
      <ArmigerLayer uid={uid} layer={front} side="front" viewBox={viewBox} res={res}>
        <OrbitHalos g={geometry} side="front" castId={run.id} />
      </ArmigerLayer>

      <div className="absolute inset-0 grid place-items-center">
        <p className="unleash-banner font-display font-bold text-3xl sm:text-5xl md:text-6xl tracking-[0.25em] text-white text-center px-4 [text-shadow:0_0_24px_#7fb0ff,0_0_60px_#4a86ff]">
          ARMIGER
          <br />
          UNLEASHED
        </p>
      </div>
    </div>
  );
}
