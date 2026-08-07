import { SectionHeading } from './SectionHeading';
import { DoubleRule } from './DoubleRule';

const JOBS = [
  {
    title: 'AI Engineer',
    org: 'Synthesys Solutions',
    dates: 'Apr 2025 – Present',
    bullets: [
      'Built a multi-lingual support chatbot that answers in plain language by pulling live context from Elasticsearch and reasoning over it with an open-source LLM (Ollama) — packaged as a microservice any website can drop in.',
      'Automated student support tickets end-to-end: the system reads an incoming ticket, searches a vector database for the closest past answers, and drafts a response back in plain language, logging every exchange to keep improving.',
      'Built an AI-powered business dashboard that turns a company\'s own stated goals and live data into a ready-made interactive report — the dashboard designs itself around what that business actually tracks, instead of a template someone has to fill in.',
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

export function Experience() {
  return (
    <section id="experience" className="w-full px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <SectionHeading kicker="Employment History" title="Experience" />
      <DoubleRule />
      <div className="flex flex-col divide-y divide-rust/15">
        {JOBS.map((job) => (
          <div
            key={job.org}
            data-reveal-group={`experience-${job.org}`}
            className="reveal-item grid grid-cols-1 gap-3 py-10 sm:grid-cols-[240px_1fr] sm:gap-10 lg:grid-cols-[280px_1fr]"
          >
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-rust">
                {job.dates}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-brown dark:text-beige">
                {job.title}
              </h3>
              <p className="font-serif text-brown/70 dark:text-beige/70">{job.org}</p>
            </div>
            <ul className="space-y-2 font-serif text-base leading-relaxed text-brown/85 dark:text-beige/85">
              {job.bullets.map((b) => (
                <li key={b} className="reveal-bullet flex gap-3">
                  <span className="mt-[0.6em] h-1 w-1 shrink-0 bg-rust" aria-hidden />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <DoubleRule />
    </section>
  );
}
