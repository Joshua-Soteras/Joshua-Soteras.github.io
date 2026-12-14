// Elder Futhark runes — the "arcane script" that text resolves out of.
export const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

const randomRune = () => RUNES[Math.floor(Math.random() * RUNES.length)];

/**
 * An incantation frame: the first `progress` (0–1) of the characters have resolved
 * into the real text, the rest are still runes. Spaces are kept so word shapes hold.
 */
export function resolveText(target: string, progress: number): string {
  const resolved = Math.floor(progress * target.length);
  let out = '';
  for (let i = 0; i < target.length; i++) {
    const c = target[i];
    out += i < resolved || c === ' ' ? c : randomRune();
  }
  return out;
}
