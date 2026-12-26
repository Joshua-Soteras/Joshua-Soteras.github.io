'use client';

import { useEffect } from 'react';
import { perf, readStored, setLite, writeStored } from '@/lib/perf';

// How we decide a machine is struggling. A frame that takes longer than LATE_MS has been missed (16.7 ms
// is 60 fps, and 8.3 ms is 120 fps, so both read as on time). A window of frames is "slow" if one in
// ten was late, or if they averaged below about 40 fps. Judging the share of late frames, not the
// median, matters: a page that stutters every few frames still has a perfectly good median.
const LATE_MS = 25;
const LATE_SHARE = 0.1;
const MEAN_SLOW_MS = 25;
const MEAN_SEVERE_MS = 40; // about 25 fps: no need to wait for a second opinion
const WINDOW = 60; // frames judged together at load (a second or so on a healthy machine)
const BURST_MIN = 30; // frames needed from one scroll to count as evidence
const STRIKES = 2; // slow verdicts before switching, so one hiccup never does it
const WATCH_MS = 12000; // how long after load we keep watching without scrolling
const SCROLL_IDLE_MS = 140;

/** 0 = healthy, 1 = slow, 2 = very slow. */
function verdict(frames: number[]) {
  const mean = frames.reduce((a, b) => a + b, 0) / frames.length;
  const late = frames.filter((f) => f > LATE_MS).length / frames.length;
  if (mean > MEAN_SEVERE_MS) return 2;
  return late >= LATE_SHARE || mean > MEAN_SLOW_MS ? 1 : 0;
}

/**
 * Renders nothing. Decides between the full look and the lite look, from three things in order:
 *  - an explicit `?perf=` choice, or a stored verdict from an earlier visit;
 *  - what the device says about itself (2 cores or less, 2 GB of memory or less);
 *  - how the page actually runs: it times its own frames while it loads (the loader is the heaviest
 *    thing on the site) and while you scroll, and goes lite after two slow verdicts (one very slow one
 *    is enough).
 * Lite mode never switches back off by itself during a visit.
 */
export default function PerfGovernor() {
  useEffect(() => {
    // 1. a choice made by hand, or remembered
    const asked = new URLSearchParams(window.location.search).get('perf');
    if (asked === 'lite') writeStored({ mode: 'lite', at: Date.now() });
    else if (asked === 'full') writeStored({ mode: 'full' });
    else if (asked === 'auto') writeStored(null);
    const stored = readStored();

    if (stored?.mode === 'lite') setLite(true);
    else setLite(false);
    // the visitor said the full look is fine: never second-guess it. The dev server is no test either: its unoptimised
    // build runs slow on any machine, and a verdict there would stick for a week.
    const detect = stored?.mode !== 'full' && process.env.NODE_ENV !== 'development';

    // 2. what the device admits to
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) || (nav.deviceMemory && nav.deviceMemory <= 2);
    if (weak && !perf.lite) setLite(true);

    // 3. what we see
    let strikes = 0;
    const judge = (frames: number[]) => {
      if (perf.lite) return;
      const v = verdict(frames);
      strikes = v === 0 ? Math.max(0, strikes - 1) : strikes + v;
      if (strikes >= STRIKES) {
        setLite(true);
        writeStored({ mode: 'lite', at: Date.now() });
      }
    };

    let raf = 0;
    let frames: number[] = [];
    let last = 0;
    let collecting = false;
    let scrolling = false;
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    let loadWatch = true;

    const reset = () => {
      frames = [];
      last = 0;
    };
    const tick = (now: number) => {
      raf = 0;
      if (!collecting || perf.lite) return;
      if (last && document.visibilityState === 'visible') frames.push(now - last);
      last = now;
      if (loadWatch && frames.length >= WINDOW) {
        judge(frames);
        reset();
      }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!detect || collecting || perf.lite) return;
      collecting = true;
      reset();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      collecting = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    // watch the load, once the first paint and hydration have settled
    const begin = setTimeout(start, 700);
    const endWatch = setTimeout(() => {
      loadWatch = false;
      if (!scrolling) stop();
    }, WATCH_MS);

    // a scroll is a second test of the same thing: it is where the page-wide cost shows up
    const onScroll = () => {
      if (!scrolling) {
        scrolling = true;
        if (!loadWatch) start();
      }
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        scrolling = false;
        if (!loadWatch) {
          if (frames.length >= BURST_MIN) judge(frames);
          stop();
        }
      }, SCROLL_IDLE_MS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const onHide = () => reset();
    document.addEventListener('visibilitychange', onHide);

    return () => {
      clearTimeout(begin);
      clearTimeout(endWatch);
      clearTimeout(scrollTimer);
      stop();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);

  return null;
}
