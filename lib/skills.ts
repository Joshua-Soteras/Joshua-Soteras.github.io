import { EXPERIENCES, PROJECTS } from './data';

/**
 * The Ascension Grid: four grids, one per discipline, after FFXV's skill menu. Each lit node is a
 * skill. Positions are offsets from the grid's empty centre, "o", in a drawing 960 wide.
 * "Used in" is NOT written by hand: each skill has a pattern that is matched against the real
 * project and experience text in `lib/data.ts`, so the grid can't claim anything the rest of the
 * site doesn't back up.
 */

export type Side = 'r' | 'l' | 't' | 'b';

export type Skill = {
  id: string;
  label: string;
  x: number;
  y: number;
  /** Where the name sits relative to the node. */
  side: Side;
  /** The side to use on phones, where the grid is narrower, if the usual rule would collide. */
  phone?: Side;
  /** On phones, put the targeted name above the reticle instead of below it. */
  aimUp?: boolean;
  /** Matched (case-insensitively) against project/experience text to find where it was used. */
  match: RegExp;
};

export type Grid = {
  id: string;
  kicker: string;
  title: string;
  blurb: string;
  emblem: 'eye' | 'crystal' | 'keys' | 'book';
  /** File name in public/assets/images/crests/. */
  crest: 'seer' | 'lions' | 'knights' | 'pillars';
  skills: Skill[];
  /** Dim, locked-looking ends of the graph. Decoration only: they are not skills. */
  sealed: Record<string, [number, number]>;
  edges: [string, string][];
};

export const GRIDS: Grid[] = [
  {
    id: 'vision',
    kicker: "THE SEER'S EYE",
    title: '3D Computer Vision',
    blurb: 'Nexus of sight: reconstruction, detection and image understanding.',
    emblem: 'eye',
    crest: 'seer',
    skills: [
      { id: 'sfm', label: 'SfM', x: -126, y: 0, side: 'b', match: /\bsfm\b|structure from motion/i },
      { id: 'dino', label: 'DINOv3', x: 126, y: 0, side: 'b', match: /dinov3/i },
      { id: 'yolo', label: 'YOLO', x: 0, y: -128, side: 'r', match: /yolo/i },
      { id: 'colmap', label: 'COLMAP', x: -198, y: -116, side: 't', match: /colmap/i },
      { id: 'recon', label: '3D Reconstruction', x: -198, y: 116, side: 'b', match: /3d reconstruction/i },
      { id: 'imgproc', label: 'Image Processing', x: 198, y: 116, side: 'b', match: /image processing/i },
    ],
    sealed: { z1: [198, -116], z2: [0, 130], z3: [-316, -168], z4: [-316, 168], z5: [316, -168], z6: [-78, -232], z7: [78, -232], z8: [-74, 236], z9: [74, 236], z10: [316, 168] },
    edges: [['o', 'sfm'], ['o', 'dino'], ['o', 'yolo'], ['o', 'z2'], ['sfm', 'colmap'], ['sfm', 'recon'], ['dino', 'imgproc'], ['dino', 'z1'], ['colmap', 'z3'], ['recon', 'z4'], ['z1', 'z5'], ['yolo', 'z6'], ['yolo', 'z7'], ['z2', 'z8'], ['z2', 'z9'], ['imgproc', 'z10']],
  },
  {
    id: 'edge',
    kicker: 'THE CRYSTAL CORE',
    title: 'Edge & On-device ML',
    blurb: 'Nexus of the core: models that run close to the person using them.',
    emblem: 'crystal',
    crest: 'lions',
    skills: [
      { id: 'pytorch', label: 'PyTorch', x: 0, y: -128, side: 'r', match: /pytorch/i },
      { id: 'executorch', label: 'ExecuTorch', x: -114, y: 66, side: 'r', match: /executorch/i },
      { id: 'llm', label: 'LLM', x: 114, y: 66, side: 'l', match: /\bllms?\b/i },
      { id: 'silicon', label: 'Apple Silicon', x: -238, y: 40, side: 'b', phone: 't', aimUp: true, match: /apple silicon/i },
      { id: 'ondevice', label: 'On-device LLMs', x: -124, y: 196, side: 'b', match: /on-device/i },
      { id: 'rag', label: 'RAG', x: 238, y: 40, side: 'b', match: /\brag\b/i },
    ],
    sealed: { z1: [-112, -200], z2: [112, -200], z3: [124, 196], z4: [-322, -46], z5: [322, -46], z6: [-52, 270], z7: [52, 270] },
    edges: [['o', 'pytorch'], ['o', 'executorch'], ['o', 'llm'], ['pytorch', 'z1'], ['pytorch', 'z2'], ['executorch', 'silicon'], ['executorch', 'ondevice'], ['llm', 'rag'], ['llm', 'z3'], ['silicon', 'z4'], ['rag', 'z5'], ['ondevice', 'z6'], ['z3', 'z7']],
  },
  {
    id: 'stack',
    kicker: 'THE ROYAL ROAD',
    title: 'Full-stack & Cloud',
    blurb: 'Nexus of the road: interfaces, services and the cloud they ship on.',
    emblem: 'keys',
    crest: 'knights',
    skills: [
      { id: 'react', label: 'React', x: 0, y: -126, side: 'r', phone: 't', match: /\breact\b(?! native)/i },
      { id: 'fastapi', label: 'FastAPI', x: -126, y: 0, side: 'b', match: /fastapi/i },
      { id: 'azure', label: 'Azure', x: 126, y: 0, side: 'b', match: /azure/i },
      { id: 'rn', label: 'React Native', x: -100, y: -226, side: 'l', phone: 't', aimUp: true, match: /react native/i },
      { id: 'node', label: 'Node.js', x: 100, y: -226, side: 'r', phone: 't', aimUp: true, match: /node\.js/i },
      { id: 'rest', label: 'REST API', x: -198, y: -116, side: 'b', match: /\brest(ful)?\b/i },
      { id: 'asp', label: 'ASP.NET Core', x: 198, y: -116, side: 't', match: /asp\s?\.net/i },
      { id: 'cicd', label: 'CI/CD', x: 198, y: 116, side: 'b', match: /ci\/cd/i },
    ],
    sealed: { z1: [-198, 116], z2: [0, 128], z3: [-316, -168], z4: [316, -168], z5: [-316, 168], z6: [316, 168], z7: [-78, 232], z8: [78, 232] },
    edges: [['o', 'react'], ['o', 'fastapi'], ['o', 'azure'], ['o', 'z2'], ['react', 'rn'], ['react', 'node'], ['fastapi', 'rest'], ['fastapi', 'z1'], ['azure', 'asp'], ['azure', 'cicd'], ['rest', 'z3'], ['asp', 'z4'], ['z1', 'z5'], ['cicd', 'z6'], ['z2', 'z7'], ['z2', 'z8']],
  },
  {
    id: 'foundations',
    kicker: 'THE FOUNDATION',
    title: 'Languages & Fundamentals',
    blurb: 'Nexus of the foundation: the languages and the theory under everything else.',
    emblem: 'book',
    crest: 'pillars',
    skills: [
      { id: 'python', label: 'Python', x: 0, y: -126, side: 'r', phone: 't', match: /python/i },
      { id: 'java', label: 'Java', x: -126, y: 0, side: 'b', match: /\bjava\b/i },
      { id: 'ds', label: 'Data Structures', x: 126, y: 0, side: 'b', match: /data structures/i },
      { id: 'js', label: 'JavaScript', x: 0, y: 128, side: 'r', match: /javascript/i },
      { id: 'cpp', label: 'C++', x: -198, y: -116, side: 't', match: /c\+\+/i },
      { id: 'oop', label: 'OOP', x: -198, y: 116, side: 'b', match: /\boop\b/i },
      { id: 'algo', label: 'Algorithms', x: 198, y: -116, side: 't', match: /algorithms/i },
    ],
    sealed: { z1: [198, 116], z2: [-80, -232], z3: [80, -232], z4: [-316, -168], z5: [-316, 168], z6: [316, -168], z7: [-78, 234], z8: [78, 234] },
    edges: [['o', 'python'], ['o', 'java'], ['o', 'ds'], ['o', 'js'], ['java', 'cpp'], ['java', 'oop'], ['ds', 'algo'], ['ds', 'z1'], ['python', 'z2'], ['python', 'z3'], ['cpp', 'z4'], ['oop', 'z5'], ['algo', 'z6'], ['js', 'z7'], ['js', 'z8']],
  },
];

/** Where a skill was put to work: matching project titles, and matching employers. */
export function usesOf(skill: Skill): { projects: string[]; work: string[] } {
  return {
    projects: PROJECTS.filter((p) => skill.match.test([p.title, p.desc, ...p.tags].join(' '))).map((p) => p.title),
    work: EXPERIENCES.filter((e) => skill.match.test([e.summary, ...e.bullets, ...e.stack].join(' '))).map((e) => e.company),
  };
}
