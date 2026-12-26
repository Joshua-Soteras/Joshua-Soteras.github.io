/**
 * ABOUT ME, drawn as a character's status screen. Every number here is sourced. Attribute levels are counted from
 * milestones (see ATTRIBUTES); the language bars are still a self-rating to tune. Sources, gathered 2026-12-26:
 *   resume   the Google Doc "Joshua Soteras - Sony revision" (the same text as public/assets/docs/resume.pdf)
 *   github   github.com/Joshua-Soteras: 27 public repos, 278 contributions in the last year, language share by bytes
 *            across his own (non-fork) repos: Python 31%, HTML 17%, TypeScript 16%, Jupyter 11%, Kotlin 8%,
 *            JavaScript 6%, C# 5%
 *   linkedin not read (LinkedIn refuses automated readers); anything only on LinkedIn still needs adding by hand
 */

/** The figure in the middle of the screen. Swap in the cut-out PNG (transparent background) when it arrives. */
export const CHARACTER_IMAGE = '/assets/images/about/character.webp';
/** true once CHARACTER_IMAGE is a cut-out: it then stands free instead of sitting in a soft round vignette. */
export const CHARACTER_IMAGE_IS_CUTOUT = true;

export const CHARACTER = {
  name: 'JOSHUA SOTERAS',
  /** the job class under the name */
  job: 'AI Software Engineer',
  /** one level per public GitHub repo */
  level: 27,
  home: 'Los Angeles, CA',
  guild: 'Cal State LA · M.S. Computer Science (Dec 2026)',
  bio: 'AI software engineer who builds retrieval, agents and vision systems, and teaches data structures on the side. Currently at Sony Pictures; finishing an M.S. with a thesis on 3D reconstruction.',
};

/** The HP / MP style bars under the name: a value out of a maximum. */
export const VITALS = [
  { key: 'GPA', value: 3.7, max: 4, shown: '3.7 / 4.0', note: 'Edison Scholar · Dean’s List' },
  { key: 'XP', value: 278, max: 365, shown: '278', note: 'GitHub contributions, last 12 months' },
];

/**
 * Attributes, like STR / MAG / VIT: one per field. Each field is a checklist of milestones worth 100 points in all; the
 * bar is the points of the ones earned, listed here. The ones still to do live in lib/levelUp.ts, which only a local
 * `npm run dev` loads: the live site never ships them. To level up, move a milestone from lib/levelUp.ts to here and
 * give it a `proof`. The bar for 100 is "among the best engineers in this field", so most fields start low.
 */
export type Milestone = { title: string; pts: number; proof: string };
export type Attribute = { key: string; name: string; blurb: string; milestones: Milestone[] };

export const ATTRIBUTES: Attribute[] = [
  {
    key: 'RAG',
    name: 'Retrieval & Search',
    blurb: 'Getting the right information to a model or a person: indexing, ranking, and measuring that it works.',
    milestones: [
      { title: 'Ship a RAG service to production', pts: 10, proof: 'Sony: production RAG service on Azure AI Search, 1,229 documents' },
      { title: 'Hybrid lexical + vector retrieval', pts: 10, proof: 'Sony: BM25 hybrid search pipeline' },
      { title: 'Measure retrieval on a labeled eval set', pts: 10, proof: 'Sony: recall 51% → 95%, top-result accuracy 74% → 90%' },
      { title: 'Build RAG from scratch, no framework', pts: 5, proof: 'Custom_Chat_Notebook repo' },
      { title: 'Run a managed search service', pts: 5, proof: 'Azure AI Search at Sony' },
      { title: 'Tune retrieval for an assistant used daily', pts: 5, proof: 'Scout surfaces 100+ internal resources' },
    ],
  },
  {
    key: 'AGT',
    name: 'Agents & LLM Apps',
    blurb: 'Systems where a model plans, calls tools and acts: harnesses, protocols, memory, evals and safety.',
    milestones: [
      { title: 'Build an agent loop from scratch with tool calling', pts: 12, proof: 'Prometheus: async tool-calling and reasoning loop' },
      { title: 'Provider-agnostic model layer', pts: 6, proof: 'Prometheus supports 3+ LLM providers' },
      { title: 'Implement a tool protocol (MCP)', pts: 6, proof: 'Prometheus: MCP-based protocol layer' },
      { title: 'Support an assistant in production', pts: 8, proof: 'Sony: Scout, automating 5+ request types' },
      { title: 'Build a multi-agent system', pts: 6, proof: 'AGENT-BAY: Google ADK agent-to-agent protocol' },
      { title: 'Agent observability', pts: 4, proof: 'Prometheus logging: 35 KB → 350 bytes per session, full diagnostics kept' },
    ],
  },
  {
    key: 'VIS',
    name: 'Computer Vision',
    blurb: 'Seeing and reconstructing the world: detection, features, geometry and 3D.',
    milestones: [
      { title: 'Real-time detection pipeline', pts: 8, proof: 'Sight (YOLOv5, under 200 ms) and Visio Memoria (YOLOv8-Face)' },
      { title: 'Self-supervised features for matching', pts: 10, proof: 'Thesis: DINOv3 lifted feature matching success 40%' },
      { title: 'Multi-view geometry: SfM, COLMAP, RANSAC', pts: 12, proof: 'Thesis 3D reconstruction pipeline' },
      { title: 'Measured gains on reconstruction', pts: 8, proof: 'Thesis: camera pose +15%, scene completeness +20%' },
      { title: 'Embedding-based identity', pts: 5, proof: 'Visio Memoria: DINOv3 ViT-B/16 face embeddings' },
    ],
  },
  {
    key: 'ML',
    name: 'Machine Learning',
    blurb: 'Training and improving models: math, experiments, scale and fine-tuning.',
    milestones: [
      { title: 'Improve a production model metric', pts: 10, proof: 'Leidos: sentiment accuracy 75% → 95%' },
      { title: 'Work fluently in PyTorch, JAX and TensorFlow', pts: 8, proof: 'Thesis (PyTorch, JAX) and coursework' },
      { title: 'Graduate ML coursework', pts: 6, proof: 'Advanced AI, Machine Learning at Cal State LA' },
      { title: 'Classical ML and optimization', pts: 6, proof: 'Store_Sales_Forecasting, Evolutionary-Algorithms repos' },
      { title: 'Optimize inference on-device', pts: 8, proof: 'Aery: 3x on-device inference with ExecuTorch' },
    ],
  },
  {
    key: 'SYS',
    name: 'Backend & Cloud',
    blurb: 'Services that stay up: APIs, infrastructure, data, reliability and security.',
    milestones: [
      { title: 'Run an authorization service on AWS', pts: 12, proof: 'Sony: OpenFGA ReBAC behind an ALB, 8+ apps onboarded' },
      { title: 'Build a REST data pipeline', pts: 8, proof: 'Leidos: ASP.NET Core pipeline on Azure/AWS' },
      { title: 'Infrastructure as code', pts: 6, proof: 'Terraform at Leidos' },
      { title: 'CI/CD', pts: 6, proof: 'GitHub Actions, Jenkins' },
      { title: 'Containers', pts: 5, proof: 'Docker, AWS ECS' },
      { title: 'Auth and sessions', pts: 5, proof: 'Aery: OAuth 2.0 + JWT with secure keystore' },
    ],
  },
  {
    key: 'MOB',
    name: 'Mobile & On-device',
    blurb: 'Apps in people\'s pockets, and models that run on the device itself.',
    milestones: [
      { title: 'Ship a mobile app to real testers', pts: 12, proof: 'Aery: React Native email client, 100+ TestFlight users' },
      { title: 'Run an LLM on-device', pts: 12, proof: 'Aery: ExecuTorch summarize / categorize / smart reply' },
      { title: 'Secure on-device storage', pts: 5, proof: 'Aery: keystore token storage' },
      { title: 'Native Android basics', pts: 5, proof: 'TaskApp (Kotlin)' },
    ],
  },
  {
    key: 'LDR',
    name: 'Teaching & Leadership',
    blurb: 'Making other people and teams better: teaching, writing, leading and deciding.',
    milestones: [
      { title: 'Teach and mentor at scale', pts: 14, proof: 'Cal State LA: 60+ students, +15% average test scores' },
      { title: 'Lead project leads', pts: 10, proof: 'ACM: 8 leaders, 2 committees, workshops of 30+' },
      { title: 'Co-found a company', pts: 10, proof: 'Aery LLC' },
      { title: 'Write public guides', pts: 10, proof: 'Student Guide, DSA visualizers, learning journal' },
      { title: 'Work across functions', pts: 6, proof: 'Leidos: 10+ person cross-functional team' },
    ],
  },
];

/**
 * Whether to show the real levels and ranks, and the level-up pages. Only on a local `npm run dev`. The live site (a
 * production build) shows every level as "?", fills every attribute and language bar to the top (so a bar's length
 * gives nothing away), leaves the ranks out, and the attributes cannot be opened.
 */
export const SHOW_LEVELS = process.env.NODE_ENV !== 'production';
/** How a level is written: the number locally, "?" on the live site. */
export const shownLevel = (n: number) => (SHOW_LEVELS ? String(n) : '?');
/** How a rank is written: its name locally, "—" on the live site. */
export const shownRank = (name: string) => (SHOW_LEVELS ? name : null);
/** How full a bar is drawn: its real fill locally, full on the live site. */
export const shownFill = (n: number) => (SHOW_LEVELS ? n : 100);

/** The bar: points of the milestones done (out of 100). */
export const attrLevel = (a: Attribute) => a.milestones.reduce((n, m) => n + m.pts, 0);

/** Ranks, like the game's: the name for a level, and the level of the next rank. */
export const RANKS = [
  { at: 0, name: 'NOVICE' },
  { at: 25, name: 'APPRENTICE' },
  { at: 50, name: 'ADEPT' },
  { at: 75, name: 'EXPERT' },
  { at: 90, name: 'MASTER' },
];
export function rankOf(level: number) {
  const i = RANKS.findLastIndex((r) => level >= r.at);
  return { name: RANKS[i].name, next: RANKS[i + 1] ?? null };
}

/** Languages: `fill` is again a self-rating, ordered by how much of his GitHub each one is. */
export const LANGUAGES: { name: string; fill: number }[] = [
  { name: 'Python', fill: 90 },
  { name: 'TypeScript', fill: 75 },
  { name: 'JavaScript', fill: 72 },
  { name: 'Java', fill: 70 },
  { name: 'C++', fill: 68 },
  { name: 'C#', fill: 55 },
  { name: 'SQL', fill: 60 },
  { name: 'C', fill: 55 },
];

/** Equipment: the tools he carries. */
/**
 * Equipment: the tools he carries. In Game Mode each sits at a corner of the stage (`corner`) with a line that ends on
 * him at `anchor`: a point on the photo itself, as fractions of its width and height (the shield at his left arm, the
 * armour at his chest, the accessory at his head, the weapon at his hands). Re-place the anchors if the photo changes.
 */
export const EQUIPMENT = [
  { slot: 'WEAPON', name: 'PyTorch', detail: 'with JAX, TensorFlow, OpenCV, YOLOv8', corner: 'br', anchor: [0.5, 0.55] },
  { slot: 'SHIELD', name: 'AWS', detail: 'ALB, ECS, CLI · Azure OpenAI & AI Search', corner: 'tl', anchor: [0.31, 0.37] },
  { slot: 'ARMOR', name: 'Docker & Terraform', detail: 'GitHub Actions, Jenkins, Linux', corner: 'bl', anchor: [0.49, 0.31] },
  { slot: 'ACCESSORY', name: 'Neovim', detail: 'Ghostty, a TOTEM split keyboard', corner: 'tr', anchor: [0.5, 0.1] },
] as const;

/** Titles earned, like the game's trophies. */
/**
 * Titles earned, like the game's trophies, in the order Game Mode strings them along its arc: the current role is the
 * middle star (`center`), so keep an odd count with it in the middle. Edison Scholar and Dean's List share a star.
 * `short` is the label on the arc; `name` and `detail` are shown in full in the Simple view and on hover.
 */
export const TITLES = [
  { name: 'Co-Founder', short: 'Co-Founder', detail: 'Aery LLC, 2025' },
  { name: 'Project Manager', short: 'Project Manager', detail: 'ACM Cal State LA, 2023 to 2025' },
  { name: 'Sony Pictures Entertainment', short: 'Sony Pictures · AI SWE Intern', detail: 'AI Software Engineer Intern, 2026', center: true },
  { name: 'Edison Scholar · Dean’s List', short: 'Edison Scholar · Dean’s List', detail: 'Cal State LA' },
  { name: 'FullyHacks 2025, 3rd Place', short: 'FullyHacks 3rd', detail: 'Constellation Tracker' },
];
