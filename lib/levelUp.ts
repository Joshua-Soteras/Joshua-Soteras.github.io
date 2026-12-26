/**
 * LOCAL ONLY: the milestones each attribute still needs, biggest payoff first on its page. Imported only by
 * components/AttributeDetail.tsx, which AboutSection loads only in a local `npm run dev`; a production build (the live
 * site) drops this file. When one is done, move it to its attribute in lib/character.ts and add a `proof`.
 * The points here plus the earned points in lib/character.ts make 100 for each attribute.
 */
export type Quest = { title: string; pts: number; learn: string; quest: string };

export const LEVEL_UP: Record<string, Quest[]> = {
  RAG: [
    { title: 'Add a reranking stage and measure its lift', pts: 10, learn: 'Cross-encoders, ColBERT-style late interaction, LLM rerankers', quest: 'Add a reranker to a pipeline with an eval set; report the change in recall@k and latency' },
    { title: 'Study chunking and document parsing', pts: 8, learn: 'Chunk size and overlap, layout-aware parsing (tables, PDFs), parent-child chunks', quest: 'Compare 3+ chunking strategies on one eval set and write up which wins and why' },
    { title: 'Fine-tune an embedding model on your own domain', pts: 10, learn: 'Contrastive loss, hard-negative mining, sentence-transformers training', quest: 'Fine-tune an open embedding model and beat the base model on your own eval set' },
    { title: 'Run your own vector index and know its trade-offs', pts: 10, learn: 'HNSW and IVF-PQ, FAISS parameters, recall versus latency versus memory', quest: 'Benchmark FAISS indexes on 1M+ vectors; chart recall against query time' },
    { title: 'Evaluate the generated answers, not just retrieval', pts: 10, learn: 'Faithfulness and groundedness metrics, LLM-as-judge and its biases, golden sets', quest: 'A regression eval suite that runs in CI and fails the build when answers get worse' },
    { title: 'Retrieval at scale', pts: 7, learn: 'Incremental indexing, freshness, sharding, caching, latency budgets', quest: 'Serve search over millions of documents under a p95 latency target with live updates' },
  ],
  AGT: [
    { title: 'Agent evals', pts: 12, learn: 'Task-success benchmarks, trajectory grading, SWE-bench / tau-bench style harnesses', quest: 'An eval suite of 50+ tasks for your agent, tracked across versions' },
    { title: 'Long-horizon memory and context management', pts: 8, learn: 'Context compaction, retrieval memory, summarization drift', quest: 'Show your agent finishing a task that overflows its context window, with numbers' },
    { title: 'Agent safety', pts: 10, learn: 'Sandboxing, permission models, prompt-injection defenses', quest: 'Run tools in a sandbox and red-team your own agent with injection attacks; fix what breaks' },
    { title: 'Cost and latency engineering', pts: 8, learn: 'Prompt caching, model routing, batching, streaming', quest: 'Cut cost per task by half with no drop in eval score' },
    { title: 'Train a model for tool use', pts: 10, learn: 'SFT on trajectories, RL from task rewards, DPO', quest: 'Fine-tune a small open model that beats its base on your agent evals' },
    { title: 'Ship an agent with real users and SLOs', pts: 10, learn: 'Rollouts, guardrails, monitoring, incident response', quest: 'An agent used weekly by outside users, with uptime and success-rate targets you track' },
  ],
  VIS: [
    { title: 'Train a vision model on your own data, with ablations', pts: 10, learn: 'Data curation, augmentation, training recipes, ablation design', quest: 'Train or fully fine-tune a model on a dataset you built, with an ablation table' },
    { title: 'Neural 3D: NeRF or Gaussian Splatting', pts: 12, learn: 'Volume rendering, 3D Gaussian Splatting, differentiable rasterization', quest: 'Implement (not just run) a 3DGS or NeRF variant and compare it to COLMAP output' },
    { title: 'Publish the thesis work', pts: 12, learn: 'Paper writing, related work, reviewer-proof experiments', quest: 'Submit to a CVPR/ICCV/ECCV workshop or post on arXiv' },
    { title: 'Deploy an optimized model on edge hardware', pts: 8, learn: 'Quantization, TensorRT / Core ML, profiling', quest: 'Run a detector on a phone or Jetson at a measured fps with accuracy kept' },
    { title: 'Write a CUDA kernel for a vision op', pts: 8, learn: 'CUDA, memory coalescing, Triton', quest: 'A custom kernel that beats the PyTorch version of one op, benchmarked' },
    { title: 'Video and tracking', pts: 7, learn: 'Multi-object tracking, optical flow, temporal models', quest: 'Add tracking to Visio Memoria and report ID-switch rate' },
  ],
  ML: [
    { title: 'Build and train a transformer from scratch', pts: 12, learn: 'Attention, tokenization, training loops (nanoGPT-level)', quest: 'Train a small language model from scratch and write up the loss curves' },
    { title: 'Math depth', pts: 8, learn: 'Probability, linear algebra, optimization; derive backprop by hand', quest: 'Work through a full text (e.g. Mathematics for ML) with exercises' },
    { title: 'Distributed training', pts: 10, learn: 'DDP, FSDP, mixed precision, gradient checkpointing', quest: 'Train on 4+ GPUs and report scaling efficiency' },
    { title: 'Experiment rigor', pts: 8, learn: 'Experiment tracking, seeds and variance, significance testing', quest: 'A project where every claim has error bars and a tracked run' },
    { title: 'Fine-tune LLMs', pts: 12, learn: 'LoRA / QLoRA, SFT, DPO, eval harnesses', quest: 'Fine-tune an open model for a task and beat a prompted baseline on a held-out set' },
    { title: 'Reproduce a recent paper end to end', pts: 12, learn: 'Reading papers critically, filling in missing details', quest: 'Reproduce a 2025-26 paper\'s main table within a few points and publish the code' },
  ],
  SYS: [
    { title: 'System design depth', pts: 12, learn: 'Designing Data-Intensive Applications; queues, caching, sharding, consistency', quest: 'Write a design doc for a distributed system and defend it in a mock senior design interview' },
    { title: 'Run workloads on Kubernetes', pts: 8, learn: 'Deployments, services, autoscaling, Helm', quest: 'Deploy a multi-service app on k8s with autoscaling and rolling updates' },
    { title: 'Observability and on-call', pts: 10, learn: 'Metrics, tracing (OpenTelemetry), SLOs, alerting, postmortems', quest: 'Define SLOs for a service you run, alert on them, and write one postmortem' },
    { title: 'Databases in depth', pts: 10, learn: 'Postgres indexes, query plans, transactions, replication', quest: 'Speed up a slow query 10x with EXPLAIN, and set up a read replica' },
    { title: 'Performance at scale', pts: 8, learn: 'Load testing (k6), profiling, back-pressure', quest: 'Load-test a service to failure, fix the bottleneck, and show the new ceiling' },
    { title: 'Security engineering', pts: 5, learn: 'Threat modeling, least-privilege IAM, secrets management', quest: 'Threat-model one of your services and close the top three findings' },
    { title: 'Cloud certification', pts: 5, learn: 'AWS Solutions Architect Associate topics', quest: 'Pass the AWS SAA (or the Azure equivalent)' },
  ],
  MOB: [
    { title: 'Public store release', pts: 12, learn: 'App Store and Play review, release trains, versioning', quest: 'An app live on the App Store or Play Store' },
    { title: 'Native iOS', pts: 10, learn: 'Swift, SwiftUI, concurrency', quest: 'Build and ship a SwiftUI app' },
    { title: 'Performance profiling', pts: 10, learn: 'Startup time, memory, battery, Instruments / Android Profiler', quest: 'Cut cold start and memory of an app by a measured amount' },
    { title: 'Offline-first sync', pts: 8, learn: 'Local databases, conflict resolution, CRDTs', quest: 'An app that works fully offline and syncs without data loss' },
    { title: 'On-device models across hardware', pts: 10, learn: 'Core ML, NNAPI / LiteRT, quantization, device benchmarking', quest: 'Benchmark one model on 3+ devices and choose a quantization per tier' },
    { title: 'Mobile CI/CD and crash analytics', pts: 8, learn: 'Fastlane / EAS, crash reporting, staged rollouts', quest: 'Automated builds to TestFlight and a crash-free rate you track' },
    { title: 'Accessibility', pts: 8, learn: 'VoiceOver / TalkBack, dynamic type, contrast', quest: 'Pass an accessibility audit on one of your apps' },
  ],
  LDR: [
    { title: 'Tech-lead a project end to end', pts: 12, learn: 'Scoping, design docs, delegation, unblocking others', quest: 'Lead a team project from design doc to launch as the tech lead' },
    { title: 'Give a talk', pts: 10, learn: 'Storytelling for technical audiences', quest: 'Speak at a meetup or conference about your RAG or thesis work' },
    { title: 'Mentor working engineers', pts: 8, learn: 'Onboarding, code review as teaching', quest: 'Onboard and mentor a new engineer or intern on your team' },
    { title: 'Design docs that get adopted', pts: 8, learn: 'RFC writing, trade-off framing', quest: 'Write an RFC your team adopts' },
    { title: 'Maintain open source', pts: 7, learn: 'Issues, reviews, releases, community', quest: 'A repo with outside contributors whose PRs you review and merge' },
    { title: 'Interview and hire', pts: 5, learn: 'Structured interviewing, calibration', quest: 'Join an interview loop and write calibrated feedback' },
  ],
};
