/**
 * The profile content shared by the simple page and the immersive room
 * (bookshelf, corkboard and monitor panels), so there is a single copy to edit.
 */

export type Milestone = {
  degree: string;
  org: string;
  dates: string;
  note?: string;
};

export type Job = {
  title: string;
  org: string;
  dates: string;
  bullets: string[];
};

export type SkillCluster = {
  label: string;
  items: string[];
};

/** Where to reach me. `value` is the text shown; `href` is where it goes. */
export const CONTACT = {
  email: { label: 'Email', value: 'krutia85@gmail.com', href: 'mailto:krutia85@gmail.com' },
  linkedin: { label: 'LinkedIn', value: 'linkedin.com/in/kruti-agrawal', href: 'https://www.linkedin.com/in/kruti-agrawal' },
  github: { label: 'GitHub', value: 'github.com/krutiagrawal', href: 'https://github.com/krutiagrawal' },
} as const;

// Spine colours of the degree books on the bookshelf, in the same order as EDUCATION (the card reuses them).
export const EDUCATION_COLORS = ['#7a2e2e', '#2f5d7c', '#2f6b4f'];

// Chronological, earliest first.
export const EDUCATION: Milestone[] = [
  {
    degree: 'Bachelor of Computer Applications',
    org: 'MIT World Peace University, Pune',
    dates: 'Jun 2018 – May 2021',
    note: 'CGPA 9.31',
  },
  {
    degree: 'Master Certification in Full Stack Development',
    org: 'ITVedant',
    dates: '2022',
  },
  {
    degree: 'Master of Computer Applications',
    org: 'SRM Institute of Science and Technology, Chennai',
    dates: 'Mar 2023 – Jan 2025',
    note: 'CGPA 9.74 · Awarded scholarship for academic performance',
  },
];

// Most recent first.
export const EXPERIENCE: Job[] = [
  {
    title: 'AI Engineer',
    org: 'Synthesys Solutions',
    dates: 'Apr 2025 – Present',
    bullets: [
      'Built a multi-lingual support chatbot that answers in plain language by pulling live context from Elasticsearch and reasoning over it with an open-source LLM (Ollama), packaged as a microservice any website can drop in.',
      'Automated student support tickets end-to-end: the system reads an incoming ticket, searches a vector database for the closest past answers, and drafts a response back in plain language, logging every exchange to keep improving.',
      'Built an AI-powered business dashboard that turns a company\'s own stated goals and live data into a ready-made interactive report. The dashboard designs itself around what that business actually tracks, instead of a template someone has to fill in.',
      'Built an adaptive learning platform that reads a resume, runs a short quiz, and compares the results against real industry benchmarks to surface specific skill gaps and generate a personal learning roadmap.',
      'Paired a LinkedIn scraper (Playwright/Puppeteer, built to respect LinkedIn\'s own rate limits) with an AI dashboard that scores which of those connections are actually worth following up with.',
      'Built a multi-tenant B2B SaaS CRM (Go, React, PostgreSQL, MongoDB) where each company gets its own configurable pipeline for tracking leads and deals.',
    ],
  },
  {
    title: 'AI Intern',
    org: 'Corizo, Pune',
    dates: 'Feb 2024 – May 2024',
    bullets: [
      'Developed AI-driven automation solutions, improving workflow efficiency by 20%.',
      'Optimized ML models through feature engineering and performance tuning, enhancing prediction accuracy.',
    ],
  },
  {
    title: 'Developer',
    org: 'Midfin Systems, Pune',
    dates: 'Feb 2022 – Oct 2022',
    bullets: [
      'Optimized company website, boosting user engagement by 30%.',
      'Developed a QR ordering app for cafes, reducing order processing time by 47%.',
      'Worked on AI-driven video analytics for Camboss & BlueVision, enabling real-time monitoring for 100+ surveillance cameras across multiple locations.',
    ],
  },
];

export const SKILL_CLUSTERS: SkillCluster[] = [
  { label: 'Languages', items: ['Python', 'TypeScript', 'JavaScript', 'Go', 'SQL'] },
  {
    label: 'GenAI & LLMs',
    items: ['LLM', 'Gen AI', 'RAG', 'Embedding Models', 'Vector Databases', 'HuggingFace', 'Transformers', 'Ollama', 'Elasticsearch'],
  },
  { label: 'ML & Vision', items: ['PyTorch', 'TensorFlow', 'Scikit-learn', 'OpenCV', 'Feature Engineering'] },
  { label: 'Data', items: ['Pandas', 'NumPy', 'PostgreSQL', 'MongoDB'] },
  { label: 'Web & Backend', items: ['React', 'Next.js', 'React Native', 'FastAPI', 'Flask', 'Node.js', 'Playwright'] },
  { label: 'Cloud & DevOps', items: ['AWS', 'Docker', 'CI/CD', 'Git'] },
];
