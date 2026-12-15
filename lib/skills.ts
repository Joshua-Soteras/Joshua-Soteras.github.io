import { EXPERIENCES, PROJECTS } from './data';

/**
 * The skills constellations. Four small star maps (the "Ascension Grid"); each star is a skill.
 * Positions are hand-placed in a 340×240 box. "Used in" is NOT written by hand: each skill has a
 * pattern that is matched against the real project and experience text in `lib/data.ts`, so the
 * grid can't claim anything the rest of the site doesn't back up.
 */

export type Skill = {
  id: string;
  label: string;
  x: number;
  y: number;
  /** Where the label sits relative to the star. */
  at: 'r' | 'l' | 't' | 'b';
  /** Matched (case-insensitively) against project/experience text to find where it was used. */
  match: RegExp;
};

export type Constellation = {
  id: string;
  kicker: string;
  title: string;
  skills: Skill[];
  edges: [string, string][];
};

export const GRID_W = 340;
export const GRID_H = 240;

export const CONSTELLATIONS: Constellation[] = [
  {
    id: 'vision',
    kicker: "THE SEER'S EYE",
    title: '3D COMPUTER VISION',
    skills: [
      { id: 'colmap', label: 'COLMAP', x: 50, y: 52, at: 'r', match: /colmap/i },
      { id: 'sfm', label: 'SfM', x: 122, y: 102, at: 'r', match: /\bsfm\b|structure from motion/i },
      { id: 'recon', label: '3D Reconstruction', x: 76, y: 172, at: 'b', match: /3d reconstruction/i },
      { id: 'imgproc', label: 'Image Processing', x: 222, y: 60, at: 't', match: /image processing/i },
      { id: 'yolo', label: 'YOLO', x: 270, y: 132, at: 'l', match: /yolo/i },
      { id: 'dino', label: 'DINOv3', x: 196, y: 188, at: 'b', match: /dinov3/i },
    ],
    edges: [['colmap', 'sfm'], ['sfm', 'recon'], ['sfm', 'imgproc'], ['imgproc', 'yolo'], ['yolo', 'dino'], ['sfm', 'dino']],
  },
  {
    id: 'edge',
    kicker: 'THE CRYSTAL CORE',
    title: 'EDGE & ON-DEVICE ML',
    skills: [
      { id: 'pytorch', label: 'PyTorch', x: 48, y: 70, at: 'r', match: /pytorch/i },
      { id: 'executorch', label: 'ExecuTorch', x: 118, y: 140, at: 'b', match: /executorch/i },
      { id: 'ondevice', label: 'On-device LLMs', x: 226, y: 172, at: 'b', match: /on-device/i },
      { id: 'llm', label: 'LLM', x: 206, y: 84, at: 't', match: /\bllms?\b/i },
      { id: 'rag', label: 'RAG', x: 292, y: 118, at: 'l', match: /\brag\b/i },
      { id: 'silicon', label: 'Apple Silicon', x: 60, y: 204, at: 'r', match: /apple silicon/i },
    ],
    edges: [['pytorch', 'executorch'], ['executorch', 'ondevice'], ['ondevice', 'llm'], ['llm', 'rag'], ['pytorch', 'llm'], ['executorch', 'silicon']],
  },
  {
    id: 'stack',
    kicker: 'THE ROYAL ROAD',
    title: 'FULL-STACK & CLOUD',
    skills: [
      { id: 'react', label: 'React', x: 40, y: 56, at: 'r', match: /\breact\b(?! native)/i },
      { id: 'rn', label: 'React Native', x: 44, y: 132, at: 'r', match: /react native/i },
      { id: 'node', label: 'Node.js', x: 150, y: 36, at: 'r', match: /node\.js/i },
      { id: 'fastapi', label: 'FastAPI', x: 134, y: 108, at: 'r', match: /fastapi/i },
      { id: 'rest', label: 'REST API', x: 252, y: 68, at: 'b', match: /\brest(ful)?\b/i },
      { id: 'asp', label: 'ASP.NET Core', x: 78, y: 202, at: 'r', match: /asp\s?\.net/i },
      { id: 'azure', label: 'Azure', x: 214, y: 160, at: 'r', match: /azure/i },
      { id: 'cicd', label: 'CI/CD', x: 296, y: 204, at: 'l', match: /ci\/cd/i },
    ],
    edges: [['rn', 'react'], ['react', 'node'], ['node', 'rest'], ['react', 'fastapi'], ['fastapi', 'azure'], ['rest', 'azure'], ['asp', 'azure'], ['azure', 'cicd']],
  },
  {
    id: 'foundations',
    kicker: 'THE FOUNDATION',
    title: 'LANGUAGES & FUNDAMENTALS',
    skills: [
      { id: 'python', label: 'Python', x: 48, y: 62, at: 'r', match: /python/i },
      { id: 'java', label: 'Java', x: 140, y: 96, at: 'r', match: /\bjava\b/i },
      { id: 'cpp', label: 'C++', x: 66, y: 148, at: 'r', match: /c\+\+/i },
      { id: 'js', label: 'JavaScript', x: 214, y: 56, at: 'r', match: /javascript/i },
      { id: 'ds', label: 'Data Structures', x: 212, y: 152, at: 'b', match: /data structures/i },
      { id: 'algo', label: 'Algorithms', x: 296, y: 112, at: 'l', match: /algorithms/i },
      { id: 'oop', label: 'OOP', x: 118, y: 200, at: 'r', match: /\boop\b/i },
    ],
    edges: [['python', 'java'], ['java', 'cpp'], ['java', 'js'], ['js', 'algo'], ['algo', 'ds'], ['java', 'ds'], ['cpp', 'oop'], ['oop', 'ds']],
  },
];

/** Where a skill was put to work: matching project titles, then matching employers. */
export function usedIn(skill: Skill): string[] {
  const inProject = PROJECTS.filter((p) => skill.match.test([p.title, p.desc, ...p.tags].join(' '))).map((p) => p.title);
  const inRole = EXPERIENCES.filter((e) => skill.match.test([e.summary, ...e.bullets, ...e.stack].join(' '))).map((e) => e.company);
  return [...inProject, ...inRole];
}
