'use client';

import { Component, type ReactNode } from 'react';

/**
 * Catches a failure inside one lazily loaded section (a code chunk that never arrived, say) so the rest of
 * the page stays up. Without it, one failed chunk replaces the whole site with Next's white error screen.
 * `fallback` is drawn instead of the section; give it a way to reload.
 */
export default class ChunkBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** The button every fallback uses. A plain reload is the one retry that always works, whatever failed. */
export function ReloadButton({ label = 'RELOAD' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="font-title tracking-[0.2em] text-sm px-5 py-3 border border-foreground/40 hover:border-foreground transition-colors"
    >
      {label}
    </button>
  );
}
