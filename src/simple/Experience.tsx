import { SectionHeading } from './SectionHeading';
import { DoubleRule } from './DoubleRule';

const JOBS = [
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
            <ul className="space-y-2 font-serif text-lg leading-relaxed text-brown/85 dark:text-beige/85">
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
