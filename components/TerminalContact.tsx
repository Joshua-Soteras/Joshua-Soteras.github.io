'use client';

import { useState, useEffect, useRef } from 'react';

const EMAIL = 'soterasjoshua@gmail.com';
const GITHUB_URL = 'https://github.com/Joshua-Soteras';
const PROMPT = 'traveler@eos:~$';

const COFFEE_ART = [
  '    ( (',
  '     ) )',
  '  .-------.',
  '  |       |]',
  '  \\  EBONY /',
  "   '-----'",
];

const SPELLS: Record<string, string> = {
  fire: 'FIRE! A lone TODO comment burns to ash.',
  blizzard: 'BLIZZARD! The failing build freezes in place.',
  thunder: 'THUNDER! Lightning arcs through the legacy code.',
  cure: 'CURE! +50 HP. The flaky test is healed.',
  haste: 'HASTE! Compile times halved for 30 seconds.',
};

const bar = (pct: number) => {
  const filled = Math.round(pct / 10);
  return '█'.repeat(filled) + '░'.repeat(10 - filled);
};

/**
 * Run a command and return the lines to print.
 * `null` means "clear the screen". Side effects (opening links, casting) live here too.
 */
function runCommand(raw: string): string[] | null {
  const [cmd, ...args] = raw.trim().toLowerCase().split(/\s+/);

  switch (cmd) {
    case 'help':
      return [
        'Available commands:',
        '  - whoami   Read the character sheet',
        '  - ls       List quests (projects)',
        '  - status   Check party status',
        '  - cast     Cast a spell (try: cast fire)',
        '  - armiger  Summon the Royal Arms',
        '  - coffee   Drink an Ebony',
        '  - roll     Roll a die (try: roll d20)',
        '  - email    Send a message via email',
        '  - github   View my GitHub profile',
        '  - clear    Clear the spellbook',
      ];

    case 'clear':
      return null;

    case 'whoami':
      return [
        'NAME     Joshua Soteras',
        'JOB      Dragoon / Black Mage',
        'FOCUS    Computer Vision + Software Engineering',
        'HOME     Los Angeles, CA',
        'FUEL     Ebony (canned coffee, obviously)',
      ];

    case 'status':
      return [
        'PARTY STATUS: OPERATIONAL',
        `HP        ${bar(100)} 100%`,
        `MP        ${bar(70)}  70%`,
        `CAFFEINE  ${bar(80)}  80%`,
      ];

    case 'cast': {
      const spell = args[0];
      // Wake the transmutation circle in the hero
      window.dispatchEvent(new Event('soteras:cast'));
      if (!spell) {
        return ['The circle stirs...', `Known spells: ${Object.keys(SPELLS).join(', ')}`];
      }
      return SPELLS[spell]
        ? [`Casting ${spell.toUpperCase()}...`, SPELLS[spell]]
        : [`"${spell}" isn't in your spellbook. The circle fizzles.`];
    }

    case 'armiger':
    case 'summon':
      window.dispatchEvent(new Event('soteras:cast'));
      return ['ARMIGER!', 'The Royal Arms answer your call. (Look at the portrait.)'];

    case 'coffee':
    case 'ebony':
      return [...COFFEE_ART, '', '> Drank an Ebony.  FOCUS +10   JITTERS +5'];

    case 'roll': {
      const sides = Number(args[0]?.replace(/^d/, '')) || 20;
      if (sides < 2 || sides > 1000) return ['Pick a die between d2 and d1000.'];
      const result = Math.floor(Math.random() * sides) + 1;
      const note = result === sides ? '  CRITICAL HIT!' : result === 1 ? '  Critical fail. The dragon sneezes.' : '';
      return [`Rolling d${sides}...  ${result}${note}`];
    }

    case 'email':
      window.location.href = `mailto:${EMAIL}`;
      return ['Sending a moogle with your message...', `Opening: mailto:${EMAIL}`];

    case 'github':
      window.open(GITHUB_URL, '_blank');
      return ['Opening GitHub profile...', `→ ${GITHUB_URL}`];

    case 'ls':
      return [
        'VISIO_MEMORIA',
        'END-TO-END_DIFFERENTIABLE_3D_RECONSTRUCTION',
        'AGENT-BAY',
        'CONSTELLATION_TRACKER',
        'SIGHT',
        'CIBI  [SEALED]',
      ];

    case 'ffxv':
      return ['> The crystal already recognises you.', '> (The whole site is the FFXV theme now.)'];

    default:
      return [`Command not found: ${cmd}. Type "help" for assistance.`];
  }
}

/**
 * TerminalContact Component
 * The contact "spellbook": a terminal-style input, moonlit blue-white on deep navy.
 */
export default function TerminalContact() {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([
    'Welcome, traveler.',
    'Type "help" for available commands.',
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const output = runCommand(input);
    setHistory((prev) => (output === null ? [] : [...prev, `${PROMPT} ${input}`, ...output]));
    setInput('');
  };

  return (
    <div className="w-full max-w-2xl mx-auto border border-glow/30 rounded-lg overflow-hidden bg-[#070d18]/90 backdrop-blur-md text-term font-mono shadow-[0_0_44px_-12px_var(--arcane)]">
      {/* Spellbook Header */}
      <div className="bg-[#dce6ee]/5 px-4 py-2 flex items-center justify-between border-b border-[#dce6ee]/15">
        <div className="flex gap-3 text-[#a8d0ff]/60 text-xs select-none" aria-hidden="true">
          <span>ᚠ</span>
          <span>ᚢ</span>
          <span>ᚦ</span>
        </div>
        <span className="text-[10px] opacity-50 uppercase tracking-widest">Spellbook_v1.0</span>
      </div>

      {/* Spellbook Body */}
      <div
        ref={scrollRef}
        className="p-4 h-64 overflow-y-auto text-sm space-y-1 scrollbar-hide"
      >
        {history.map((line, i) => (
          <div key={i} className="whitespace-pre-wrap break-all">
            {line}
          </div>
        ))}

        <form onSubmit={handleCommand} className="flex items-center gap-2 pt-2">
          <span className="text-[#d08a43] shrink-0">{PROMPT}</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Terminal command"
            className="bg-transparent border-none outline-none flex-1 text-term caret-[#d08a43]"
          />
        </form>
      </div>
    </div>
  );
}
