import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import type { BladeShape } from '@/lib/armiger';
import { ARM_POINTS } from '@/lib/armTargets';

/**
 * What the weapons in the contact scene do when touched. Contact.tsx owns the state and passes this to the graveyard
 * and the centre blade; each weapon is a link (focusable, Enter opens it) that names a project or a role when it is
 * hovered, focused or, on a phone, tapped once, and jumps to it when clicked (tapped again on a phone).
 */
export type ArmHandlers = {
  /** the weapon whose name is showing */
  active: BladeShape | null;
  onEnter: (shape: BladeShape, pointerType: string) => void;
  onLeave: (shape: BladeShape, pointerType: string) => void;
  /** remembers whether the last press was a finger, to tell a first tap (show the name) from a second (go) */
  onDown: (pointerType: string) => void;
  onClick: (shape: BladeShape) => void;
  /** keyboard focus only (see armProps) */
  onFocus: (shape: BladeShape) => void;
  onBlur: (shape: BladeShape) => void;
  /** go now: Enter or Space on a focused weapon, or a tap on the name */
  onGo: (shape: BladeShape) => void;
};

/** the props that make an SVG <g> a weapon link */
export function armProps(arms: ArmHandlers, shape: BladeShape) {
  const t = ARM_POINTS[shape];
  return {
    'data-arm': '',
    role: 'link',
    tabIndex: 0,
    'aria-label': `${t.kind === 'PROJECT' ? 'Project' : 'Experience'}: ${t.name}. ${t.detail}`,
    className: 'pointer-events-auto cursor-pointer outline-none',
    onPointerEnter: (e: PointerEvent) => arms.onEnter(shape, e.pointerType),
    onPointerLeave: (e: PointerEvent) => arms.onLeave(shape, e.pointerType),
    onPointerDown: (e: PointerEvent) => arms.onDown(e.pointerType),
    onClick: () => arms.onClick(shape),
    // a mouse click or a tap also focuses the element, and that must not count as "show the name": only the keyboard does
    onFocus: (e: { currentTarget: Element }) => {
      if (e.currentTarget.matches(':focus-visible')) arms.onFocus(shape);
    },
    onBlur: () => arms.onBlur(shape),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        arms.onGo(shape);
      }
    },
  } as const;
}

/**
 * The name that appears over a weapon. It sits in an `absolute` parent: `style` gives its left and top, and it grows
 * upward from that point. With a mouse it is only a caption (the weapon is the link); on a phone it is the thing to tap.
 */
export function ArmLabel({ shape, arms, style }: { shape: BladeShape; arms: ArmHandlers; style: CSSProperties }) {
  const t = ARM_POINTS[shape];
  return (
    <button
      type="button"
      data-arm=""
      tabIndex={-1}
      aria-hidden="true"
      onClick={() => arms.onGo(shape)}
      style={style}
      className="arm-label pointer-events-none absolute z-20 -mt-2 w-max max-w-[11rem] -translate-x-1/2 -translate-y-full text-center [@media(hover:none)]:pointer-events-auto"
    >
      <span className="block text-balance font-display text-[0.6875rem] font-bold leading-snug tracking-[0.14em] text-foreground sm:text-xs">{t.name}</span>
      <span className="block font-mono text-[0.625rem] leading-snug text-glow">
        {t.kind === 'PROJECT' ? 'PROJECT' : 'EXPERIENCE'} · {t.detail}
      </span>
      <span className="hidden font-mono text-[0.625rem] font-bold tracking-widest text-gold [@media(hover:none)]:block">TAP TO OPEN</span>
    </button>
  );
}
