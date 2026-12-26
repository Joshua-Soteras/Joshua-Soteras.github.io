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
export const CHARACTER_IMAGE = '/assets/images/profile.webp';
/** true once CHARACTER_IMAGE is a cut-out: it then stands free instead of sitting in a soft round vignette. */
export const CHARACTER_IMAGE_IS_CUTOUT = false;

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
 * Attributes, like STR / MAG / VIT: one per field. Each is a checklist of milestones whose points add up to 100; the
 * bar is the points of the ones marked `done`, so it moves only when something is actually done. To level up, do a
 * milestone and flip `done` to true, with `proof` saying what showed it. `learn` is what to study, `quest` what to
 * build or do to prove it. The bar for 100 is "among the best engineers in this field", so most fields start low.
 */
export type Milestone = { title: string; pts: number; done: boolean; proof?: string; learn?: string; quest?: string };
export type Attribute = { key: string; name: string; blurb: string; milestones: Milestone[] };

export const ATTRIBUTES: Attribute[] = [
  {
    key: 'RAG',
    name: 'Retrieval & Search',
    blurb: 'Getting the right information to a model or a person: indexing, ranking, and measuring that it works.',
    milestones: [
      { title: 'Ship a RAG service to production', pts: 10, done: true, proof: 'Sony: production RAG service on Azure AI Search, 1,229 documents' },
      { title: 'Hybrid lexical + vector retrieval', pts: 10, done: true, proof: 'Sony: BM25 hybrid search pipeline' },
      { title: 'Measure retrieval on a labeled eval set', pts: 10, done: true, proof: 'Sony: recall 51% → 95%, top-result accuracy 74% → 90%' },
      { title: 'Build RAG from scratch, no framework', pts: 5, done: true, proof: 'Custom_Chat_Notebook repo' },
      { title: 'Run a managed search service', pts: 5, done: true, proof: 'Azure AI Search at Sony' },
      { title: 'Tune retrieval for an assistant used daily', pts: 5, done: true, proof: 'Scout surfaces 100+ internal resources' },
      { title: 'Add a reranking stage and measure its lift', pts: 10, done: false, learn: 'Cross-encoders, ColBERT-style late interaction, LLM rerankers', quest: 'Add a reranker to a pipeline with an eval set; report the change in recall@k and latency' },
      { title: 'Study chunking and document parsing', pts: 8, done: false, learn: 'Chunk size and overlap, layout-aware parsing (tables, PDFs), parent-child chunks', quest: 'Compare 3+ chunking strategies on one eval set and write up which wins and why' },
      { title: 'Fine-tune an embedding model on your own domain', pts: 10, done: false, learn: 'Contrastive loss, hard-negative mining, sentence-transformers training', quest: 'Fine-tune an open embedding model and beat the base model on your own eval set' },
      { title: 'Run your own vector index and know its trade-offs', pts: 10, done: false, learn: 'HNSW and IVF-PQ, FAISS parameters, recall versus latency versus memory', quest: 'Benchmark FAISS indexes on 1M+ vectors; chart recall against query time' },
      { title: 'Evaluate the generated answers, not just retrieval', pts: 10, done: false, learn: 'Faithfulness and groundedness metrics, LLM-as-judge and its biases, golden sets', quest: 'A regression eval suite that runs in CI and fails the build when answers get worse' },
      { title: 'Retrieval at scale', pts: 7, done: false, learn: 'Incremental indexing, freshness, sharding, caching, latency budgets', quest: 'Serve search over millions of documents under a p95 latency target with live updates' },
    ],
  },
  {
    key: 'AGT',
    name: 'Agents & LLM Apps',
    blurb: 'Systems where a model plans, calls tools and acts: harnesses, protocols, memory, evals and safety.',
    milestones: [
      { title: 'Build an agent loop from scratch with tool calling', pts: 12, done: true, proof: 'Prometheus: async tool-calling and reasoning loop' },
      { title: 'Provider-agnostic model layer', pts: 6, done: true, proof: 'Prometheus supports 3+ LLM providers' },
      { title: 'Implement a tool protocol (MCP)', pts: 6, done: true, proof: 'Prometheus: MCP-based protocol layer' },
      { title: 'Support an assistant in production', pts: 8, done: true, proof: 'Sony: Scout, automating 5+ request types' },
      { title: 'Build a multi-agent system', pts: 6, done: true, proof: 'AGENT-BAY: Google ADK agent-to-agent protocol' },
      { title: 'Agent observability', pts: 4, done: true, proof: 'Prometheus logging: 35 KB → 350 bytes per session, full diagnostics kept' },
      { title: 'Agent evals', pts: 12, done: false, learn: 'Task-success benchmarks, trajectory grading, SWE-bench / tau-bench style harnesses', quest: 'An eval suite of 50+ tasks for your agent, tracked across versions' },
      { title: 'Long-horizon memory and context management', pts: 8, done: false, learn: 'Context compaction, retrieval memory, summarization drift', quest: 'Show your agent finishing a task that overflows its context window, with numbers' },
      { title: 'Agent safety', pts: 10, done: false, learn: 'Sandboxing, permission models, prompt-injection defenses', quest: 'Run tools in a sandbox and red-team your own agent with injection attacks; fix what breaks' },
      { title: 'Cost and latency engineering', pts: 8, done: false, learn: 'Prompt caching, model routing, batching, streaming', quest: 'Cut cost per task by half with no drop in eval score' },
      { title: 'Train a model for tool use', pts: 10, done: false, learn: 'SFT on trajectories, RL from task rewards, DPO', quest: 'Fine-tune a small open model that beats its base on your agent evals' },
      { title: 'Ship an agent with real users and SLOs', pts: 10, done: false, learn: 'Rollouts, guardrails, monitoring, incident response', quest: 'An agent used weekly by outside users, with uptime and success-rate targets you track' },
    ],
  },
  {
    key: 'VIS',
    name: 'Computer Vision',
    blurb: 'Seeing and reconstructing the world: detection, features, geometry and 3D.',
    milestones: [
      { title: 'Real-time detection pipeline', pts: 8, done: true, proof: 'Sight (YOLOv5, under 200 ms) and Visio Memoria (YOLOv8-Face)' },
      { title: 'Self-supervised features for matching', pts: 10, done: true, proof: 'Thesis: DINOv3 lifted feature matching success 40%' },
      { title: 'Multi-view geometry: SfM, COLMAP, RANSAC', pts: 12, done: true, proof: 'Thesis 3D reconstruction pipeline' },
      { title: 'Measured gains on reconstruction', pts: 8, done: true, proof: 'Thesis: camera pose +15%, scene completeness +20%' },
      { title: 'Embedding-based identity', pts: 5, done: true, proof: 'Visio Memoria: DINOv3 ViT-B/16 face embeddings' },
      { title: 'Train a vision model on your own data, with ablations', pts: 10, done: false, learn: 'Data curation, augmentation, training recipes, ablation design', quest: 'Train or fully fine-tune a model on a dataset you built, with an ablation table' },
      { title: 'Neural 3D: NeRF or Gaussian Splatting', pts: 12, done: false, learn: 'Volume rendering, 3D Gaussian Splatting, differentiable rasterization', quest: 'Implement (not just run) a 3DGS or NeRF variant and compare it to COLMAP output' },
      { title: 'Publish the thesis work', pts: 12, done: false, learn: 'Paper writing, related work, reviewer-proof experiments', quest: 'Submit to a CVPR/ICCV/ECCV workshop or post on arXiv' },
      { title: 'Deploy an optimized model on edge hardware', pts: 8, done: false, learn: 'Quantization, TensorRT / Core ML, profiling', quest: 'Run a detector on a phone or Jetson at a measured fps with accuracy kept' },
      { title: 'Write a CUDA kernel for a vision op', pts: 8, done: false, learn: 'CUDA, memory coalescing, Triton', quest: 'A custom kernel that beats the PyTorch version of one op, benchmarked' },
      { title: 'Video and tracking', pts: 7, done: false, learn: 'Multi-object tracking, optical flow, temporal models', quest: 'Add tracking to Visio Memoria and report ID-switch rate' },
    ],
  },
  {
    key: 'ML',
    name: 'Machine Learning',
    blurb: 'Training and improving models: math, experiments, scale and fine-tuning.',
    milestones: [
      { title: 'Improve a production model metric', pts: 10, done: true, proof: 'Leidos: sentiment accuracy 75% → 95%' },
      { title: 'Work fluently in PyTorch, JAX and TensorFlow', pts: 8, done: true, proof: 'Thesis (PyTorch, JAX) and coursework' },
      { title: 'Graduate ML coursework', pts: 6, done: true, proof: 'Advanced AI, Machine Learning at Cal State LA' },
      { title: 'Classical ML and optimization', pts: 6, done: true, proof: 'Store_Sales_Forecasting, Evolutionary-Algorithms repos' },
      { title: 'Optimize inference on-device', pts: 8, done: true, proof: 'Aery: 3x on-device inference with ExecuTorch' },
      { title: 'Build and train a transformer from scratch', pts: 12, done: false, learn: 'Attention, tokenization, training loops (nanoGPT-level)', quest: 'Train a small language model from scratch and write up the loss curves' },
      { title: 'Math depth', pts: 8, done: false, learn: 'Probability, linear algebra, optimization; derive backprop by hand', quest: 'Work through a full text (e.g. Mathematics for ML) with exercises' },
      { title: 'Distributed training', pts: 10, done: false, learn: 'DDP, FSDP, mixed precision, gradient checkpointing', quest: 'Train on 4+ GPUs and report scaling efficiency' },
      { title: 'Experiment rigor', pts: 8, done: false, learn: 'Experiment tracking, seeds and variance, significance testing', quest: 'A project where every claim has error bars and a tracked run' },
      { title: 'Fine-tune LLMs', pts: 12, done: false, learn: 'LoRA / QLoRA, SFT, DPO, eval harnesses', quest: 'Fine-tune an open model for a task and beat a prompted baseline on a held-out set' },
      { title: 'Reproduce a recent paper end to end', pts: 12, done: false, learn: 'Reading papers critically, filling in missing details', quest: 'Reproduce a 2025-26 paper\'s main table within a few points and publish the code' },
    ],
  },
  {
    key: 'SYS',
    name: 'Backend & Cloud',
    blurb: 'Services that stay up: APIs, infrastructure, data, reliability and security.',
    milestones: [
      { title: 'Run an authorization service on AWS', pts: 12, done: true, proof: 'Sony: OpenFGA ReBAC behind an ALB, 8+ apps onboarded' },
      { title: 'Build a REST data pipeline', pts: 8, done: true, proof: 'Leidos: ASP.NET Core pipeline on Azure/AWS' },
      { title: 'Infrastructure as code', pts: 6, done: true, proof: 'Terraform at Leidos' },
      { title: 'CI/CD', pts: 6, done: true, proof: 'GitHub Actions, Jenkins' },
      { title: 'Containers', pts: 5, done: true, proof: 'Docker, AWS ECS' },
      { title: 'Auth and sessions', pts: 5, done: true, proof: 'Aery: OAuth 2.0 + JWT with secure keystore' },
      { title: 'System design depth', pts: 12, done: false, learn: 'Designing Data-Intensive Applications; queues, caching, sharding, consistency', quest: 'Write a design doc for a distributed system and defend it in a mock senior design interview' },
      { title: 'Run workloads on Kubernetes', pts: 8, done: false, learn: 'Deployments, services, autoscaling, Helm', quest: 'Deploy a multi-service app on k8s with autoscaling and rolling updates' },
      { title: 'Observability and on-call', pts: 10, done: false, learn: 'Metrics, tracing (OpenTelemetry), SLOs, alerting, postmortems', quest: 'Define SLOs for a service you run, alert on them, and write one postmortem' },
      { title: 'Databases in depth', pts: 10, done: false, learn: 'Postgres indexes, query plans, transactions, replication', quest: 'Speed up a slow query 10x with EXPLAIN, and set up a read replica' },
      { title: 'Performance at scale', pts: 8, done: false, learn: 'Load testing (k6), profiling, back-pressure', quest: 'Load-test a service to failure, fix the bottleneck, and show the new ceiling' },
      { title: 'Security engineering', pts: 5, done: false, learn: 'Threat modeling, least-privilege IAM, secrets management', quest: 'Threat-model one of your services and close the top three findings' },
      { title: 'Cloud certification', pts: 5, done: false, learn: 'AWS Solutions Architect Associate topics', quest: 'Pass the AWS SAA (or the Azure equivalent)' },
    ],
  },
  {
    key: 'MOB',
    name: 'Mobile & On-device',
    blurb: 'Apps in people\'s pockets, and models that run on the device itself.',
    milestones: [
      { title: 'Ship a mobile app to real testers', pts: 12, done: true, proof: 'Aery: React Native email client, 100+ TestFlight users' },
      { title: 'Run an LLM on-device', pts: 12, done: true, proof: 'Aery: ExecuTorch summarize / categorize / smart reply' },
      { title: 'Secure on-device storage', pts: 5, done: true, proof: 'Aery: keystore token storage' },
      { title: 'Native Android basics', pts: 5, done: true, proof: 'TaskApp (Kotlin)' },
      { title: 'Public store release', pts: 12, done: false, learn: 'App Store and Play review, release trains, versioning', quest: 'An app live on the App Store or Play Store' },
      { title: 'Native iOS', pts: 10, done: false, learn: 'Swift, SwiftUI, concurrency', quest: 'Build and ship a SwiftUI app' },
      { title: 'Performance profiling', pts: 10, done: false, learn: 'Startup time, memory, battery, Instruments / Android Profiler', quest: 'Cut cold start and memory of an app by a measured amount' },
      { title: 'Offline-first sync', pts: 8, done: false, learn: 'Local databases, conflict resolution, CRDTs', quest: 'An app that works fully offline and syncs without data loss' },
      { title: 'On-device models across hardware', pts: 10, done: false, learn: 'Core ML, NNAPI / LiteRT, quantization, device benchmarking', quest: 'Benchmark one model on 3+ devices and choose a quantization per tier' },
      { title: 'Mobile CI/CD and crash analytics', pts: 8, done: false, learn: 'Fastlane / EAS, crash reporting, staged rollouts', quest: 'Automated builds to TestFlight and a crash-free rate you track' },
      { title: 'Accessibility', pts: 8, done: false, learn: 'VoiceOver / TalkBack, dynamic type, contrast', quest: 'Pass an accessibility audit on one of your apps' },
    ],
  },
  {
    key: 'LDR',
    name: 'Teaching & Leadership',
    blurb: 'Making other people and teams better: teaching, writing, leading and deciding.',
    milestones: [
      { title: 'Teach and mentor at scale', pts: 14, done: true, proof: 'Cal State LA: 60+ students, +15% average test scores' },
      { title: 'Lead project leads', pts: 10, done: true, proof: 'ACM: 8 leaders, 2 committees, workshops of 30+' },
      { title: 'Co-found a company', pts: 10, done: true, proof: 'Aery LLC' },
      { title: 'Write public guides', pts: 10, done: true, proof: 'Student Guide, DSA visualizers, learning journal' },
      { title: 'Work across functions', pts: 6, done: true, proof: 'Leidos: 10+ person cross-functional team' },
      { title: 'Tech-lead a project end to end', pts: 12, done: false, learn: 'Scoping, design docs, delegation, unblocking others', quest: 'Lead a team project from design doc to launch as the tech lead' },
      { title: 'Give a talk', pts: 10, done: false, learn: 'Storytelling for technical audiences', quest: 'Speak at a meetup or conference about your RAG or thesis work' },
      { title: 'Mentor working engineers', pts: 8, done: false, learn: 'Onboarding, code review as teaching', quest: 'Onboard and mentor a new engineer or intern on your team' },
      { title: 'Design docs that get adopted', pts: 8, done: false, learn: 'RFC writing, trade-off framing', quest: 'Write an RFC your team adopts' },
      { title: 'Maintain open source', pts: 7, done: false, learn: 'Issues, reviews, releases, community', quest: 'A repo with outside contributors whose PRs you review and merge' },
      { title: 'Interview and hire', pts: 5, done: false, learn: 'Structured interviewing, calibration', quest: 'Join an interview loop and write calibrated feedback' },
    ],
  },
];

/**
 * Whether to show the real levels and ranks. Only on a local `npm run dev`: the live site (a production build) shows
 * the level as "?" and the rank as "—", so the numbers stay Joshua's own.
 */
export const SHOW_LEVELS = process.env.NODE_ENV !== 'production';
/** How a level is written: the number locally, "?" on the live site. */
export const shownLevel = (n: number) => (SHOW_LEVELS ? String(n) : '?');
/** How a rank is written: its name locally, "—" on the live site. */
export const shownRank = (name: string) => (SHOW_LEVELS ? name : '—');

/** The bar: points of the milestones done (out of 100). */
export const attrLevel = (a: Attribute) => a.milestones.reduce((n, m) => n + (m.done ? m.pts : 0), 0);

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
export const EQUIPMENT = [
  { slot: 'WEAPON', name: 'PyTorch', detail: 'with JAX, TensorFlow, OpenCV, YOLOv8' },
  { slot: 'SHIELD', name: 'AWS', detail: 'ALB, ECS, CLI · Azure OpenAI & AI Search' },
  { slot: 'ARMOR', name: 'Docker & Terraform', detail: 'GitHub Actions, Jenkins, Linux' },
  { slot: 'ACCESSORY', name: 'Neovim', detail: 'Ghostty, a TOTEM split keyboard' },
];

/** Titles earned, like the game's trophies. */
export const TITLES = [
  { name: 'Edison Scholar', detail: 'Cal State LA' },
  { name: 'Dean’s List', detail: 'Cal State LA' },
  { name: 'FullyHacks 2025, 3rd Place', detail: 'Constellation Tracker' },
  { name: 'Co-Founder', detail: 'Aery LLC, 2025' },
  { name: 'Project Manager', detail: 'ACM Cal State LA, 2023 to 2025' },
];
