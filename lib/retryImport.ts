/**
 * Loads a code-split chunk, trying again if the network drops it or leaves it hanging. On a phone with a weak
 * signal a chunk request can fail once and succeed a second later, or stall without ever answering; without
 * this the whole page used to be replaced by Next's white "Application error" screen (measured 2026-12-24,
 * see docs/perf/README.md).
 *
 *   dynamic(() => retryImport(() => import('./Skills')), { ssr: false })
 */
const ATTEMPT_MS = 12000; // an attempt that has not answered by now is treated as failed

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('chunk request timed out')), ATTEMPT_MS);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e: unknown) => { clearTimeout(t); reject(e); },
    );
  });
}

export function retryImport<T>(load: () => Promise<T>, tries = 3, waitMs = 700): Promise<T> {
  return withTimeout(load()).catch((err: unknown) => {
    if (tries <= 1) throw err;
    return new Promise<void>((resolve) => setTimeout(resolve, waitMs)).then(() =>
      retryImport(load, tries - 1, waitMs * 2),
    );
  });
}
