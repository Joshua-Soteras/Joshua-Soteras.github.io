/**
 * The site's content: projects and work experience. Kept in one place so the portfolio
 * sections and the skills constellation (which derives "used in" from this data) agree.
 */

/** Where to reach Joshua. The contact constellation draws one star for each. */
export const CONTACT_LINKS = {
  email: 'mailto:soterasjoshua@gmail.com',
  github: 'https://github.com/Joshua-Soteras',
  linkedin: 'https://www.linkedin.com/in/joshua-soteras/',
  resume: '/assets/docs/resume.pdf',
  // Guides I've written, hung round the blade (layer 2 of the contact sky).
  studentGuide: 'https://soteras.dev/student-guide/',
  dsaVisualizers: 'https://soteras.dev/DSA.github.io/',
  learningJournal: 'https://soteras.dev/learning-journal/',
} as const;

/**
 * The learning journal (a site of its own), named CODEX on this one, with "Acta Diurna" as its Latin line: Rome's
 * daily record, posted in the Forum. It is linked from the menu (components/MenuShell.tsx) and the About Me nameplate.
 */
export const CODEX = { name: 'CODEX', latin: 'Acta Diurna', href: CONTACT_LINKS.learningJournal, about: 'what I learn, day by day' } as const;

export type Project = {
  title: string;
  desc: string;
  tags: string[];
  image?: string;
  href?: string;
};

export type Experience = {
  company: string;
  role: string;
  /** Short name for the party gauges on the overview (STATUS). */
  short: string;
  location: string;
  period: string;
  bullets: string[];
  /** Text shown in the logo tile until a logo file is provided. */
  monogram: string;
  /** Optional logo, e.g. '/assets/images/companies/leidos.svg' (put the file in public/). */
  logo?: string;
  /** Set to 'light' for a logo drawn in dark ink or a dark colour (it would sink into the dark tile, most of all in the grayscale state): it gets a white plate. */
  logoBackdrop?: 'light';
  /** Set to 'fill' for a logo that is a full-bleed square tile (Aery's purple one): it fills the whole round mount instead of sitting small inside it, which left a dark ring and clipped corners. */
  logoFit?: 'fill';
  /** Short plain-language summary. Not shown on the page; the skills constellation searches it to link skills to jobs. */
  summary: string;
  metrics: { value: string; label: string }[];
  stack: string[];
  /** Optional screenshots/photos for the hover panel, e.g. '/assets/images/experience/aery-1.png'. */
  images?: string[];
};

export const PROJECTS: Project[] = [
  {
    title: "VISIO MEMORIA",
    desc: "A real-time facial recognition pipeline combining YOLOv8-Face detection with DINOv3 ViT-B/16 embeddings, running locally on Apple Silicon with a planned FAISS + SQLite identity database.",
    tags: ["Python", "PyTorch", "YOLOv8", "DINOv3", "RAG"],
    image: "/assets/images/projects/vm_cropped.webp",
    href: "https://github.com/Joshua-Soteras/Visio_Memoria",
  },
  {
    title: "END-TO-END DIFFERENTIABLE 3D RECONSTRUCTION",
    desc: "Building a unified, end-to-end differentiable pipeline that addresses current constraints in Structure from Motion (SfM) for more robust, context-aware 3D spatial models.",
    tags: ["Python", "PyTorch", "COLMAP", "DINOv3"],
    image: "/assets/images/projects/thesis-logo.webp",
  },
  {
    title: "AGENT-BAY",
    desc: "An intelligent e-commerce platform using Google ADK's Agent-to-Agent protocol to automatically create, manage, and negotiate product listings across eBay and Etsy with AI-powered pricing strategies.",
    tags: ["Google ADK", "Python", "React", "FastAPI"],
    image: "/assets/images/projects/agentbay-logo.webp",
    href: "https://github.com/sskarz/AgentBay",
  },
  {
    title: "CONSTELLATION TRACKER",
    desc: "A web app that turns daily habits into constellations in the night sky. Each completed day lights up a star — connect them all to complete the constellation. 3rd place at FullyHacks 2025.",
    tags: ["React", "OpenAI", "Cerebras"],
    image: "/assets/images/projects/constellation-tracker.webp",
    href: "https://github.com/sskarz/constellation-tracker",
  },
  {
    title: "SIGHT",
    desc: "A React web app for the visually impaired featuring YOLOv5 object detection with 92% accuracy across 80 object classes and sub-200ms inference time for real-time awareness.",
    tags: ["YOLOv5", "JavaScript", "React", "Node.js"],
    image: "/assets/images/projects/sight-eye.svg",
    href: "https://github.com/jasonly027/Sight",
  },
];

export const EXPERIENCES: Experience[] = [
  {
    company: "SONY PICTURES ENTERTAINMENT",
    short: "SONY PICTURES",
    role: "AI Software Engineer Intern",
    location: "Culver City, CA",
    period: "SEP 2026 — PRESENT",
    monogram: "SP",
    logo: "/assets/images/companies/sony-pictures.png",
    logoBackdrop: "light",
    summary: "Builds production AI and platform services at Sony Pictures Entertainment: adopted, fine-tuned and now supports \"Scout,\" a Moveworks-powered assistant, lifted a production RAG service on Azure AI Search with BM25 hybrid search, and onboards enterprise apps onto a centralized ReBAC authorization service (OpenFGA) on AWS.",
    metrics: [
      { value: "51% → 95%", label: "RAG RECALL" },
      { value: "8+", label: "ENTERPRISE APPS ONBOARDED" },
    ],
    stack: ["RAG", "Azure AI Search", "BM25 Hybrid Search", "OpenFGA", "AWS", "Moveworks"],
    images: ["/assets/images/experience/sony-lot.jpg"],
    bullets: [
      "Adopted, fine-tuned and now support \"Scout,\" a production Moveworks-powered assistant that automates 5+ types of routine requests, surfaces 100+ internal resources, and streamlines ticket triage to reduce resolution times.",
      "Boosted retrieval performance for a production RAG service on Azure AI Search across 1,229 documents, increasing recall from 51% to 95% and top-result accuracy from 74% to 90% by architecting a BM25 hybrid search pipeline.",
      "Onboarded 8+ enterprise applications onto a centralized ReBAC authorization service (OpenFGA) on AWS behind an Application Load Balancer, and streamlined the process to enable developers to onboard future applications.",
    ],
  },
  {
    company: "LEIDOS QTC MANAGEMENT",
    short: "LEIDOS",
    role: "Software Engineer Intern",
    location: "Los Angeles, CA",
    period: "AUG 2024 — MAY 2025",
    monogram: "LQ",
    logo: "/assets/images/companies/leidos.png",
    logoBackdrop: "light",
    summary: "Part of a 10+ person team building survey-analytics tooling: a KPI dashboard, a RESTful ingestion pipeline on ASP.NET Core and Azure, and an LLM-based sentiment model that automated manual review.",
    metrics: [
      { value: "6h → 2.4h", label: "WEEKLY DATA ANALYSIS" },
      { value: "75% → 95%", label: "SENTIMENT ACCURACY" },
    ],
    stack: ["ASP.NET Core", "Azure", "REST API", "CI/CD", "LLM"],
    images: ["/assets/images/experience/leidos-team.jpg"],
    bullets: [
      "Collaborated cross-functionally with a 10+ person team developing a KPI dashboard that cut weekly data analysis time from 6 to 2.4 hours, boosting team efficiency by 40%.",
      "Engineered a RESTful data processing pipeline in ASP .NET Core + Azure Services to automate survey ingestion and dashboard analytics, with CI/CD practices.",
      "Optimized a Sentiment Analysis model's accuracy from 75% to 95% using a trained LLM, automating manual review and enabling faster responses to critical feedback.",
    ],
  },
  {
    company: "AERY LLC",
    short: "AERY",
    role: "Software Engineer",
    location: "Los Angeles, CA",
    period: "JAN 2025 — JUN 2025",
    monogram: "AE",
    logo: "/assets/images/companies/aery.webp",
    logoFit: "fill",
    summary: "Shipped a cross-platform email client with a swipe-card UI where summarizing, categorizing and smart replies run on-device. Tuned model and memory trade-offs with ExecuTorch and secured sessions with OAuth 2.0 + JWT.",
    metrics: [
      { value: "3x", label: "ON-DEVICE INFERENCE SPEED" },
      { value: "100+", label: "TESTFLIGHT USERS" },
    ],
    stack: ["React Native", "ExecuTorch", "On-device LLMs", "OAuth 2.0", "JWT"],
    bullets: [
      "Launched a cross-platform React Native email client with a swipe-card UI and on-device LLMs for summarize/categorize/smart-reply; shipped to 100+ TestFlight users.",
      "Achieved 3x on-device inference speed by embedding ExecuTorch and tuning model/memory trade-offs, enabling minimal latency for real-time AI-powered features.",
      "Implemented OAuth 2.0 + JWT with secure keystore token storage for robust auth/session management.",
    ],
  },
  {
    company: "CALIFORNIA STATE UNIVERSITY, LOS ANGELES",
    short: "CAL STATE LA",
    role: "Computer Science Teaching Associate",
    location: "Los Angeles, CA",
    period: "AUG 2025 — PRESENT",
    monogram: "CS",
    logo: "/assets/images/companies/csula.svg",
    logoBackdrop: "light",
    summary: "Teaching associate for Data Structures, Algorithms and OOP: targeted technical instruction plus weekly lab facilitation.",
    metrics: [
      { value: "60+", label: "STUDENTS MENTORED" },
      { value: "+15%", label: "AVG TEST SCORES" },
    ],
    stack: ["Java", "C++", "Python", "Data Structures", "Algorithms", "OOP"],
    images: ["/assets/images/experience/csula-tutor.jpg"],
    bullets: [
      "Mentored 60+ students in Data Structures, Algorithms (DSA), and OOP (Java/C++/Python), driving a 15% increase in average test scores through targeted technical instruction and weekly lab facilitation.",
    ],
  },
];
