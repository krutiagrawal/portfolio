import { SectionHeading } from './SectionHeading';
import { DoubleRule } from './DoubleRule';

const SCHOOLS = [
  {
    degree: 'Master of Computer Applications',
    org: 'SRM Institute of Science and Technology, Chennai',
    dates: 'Mar 2023 – Jan 2025',
    note: 'CGPA 9.74 · Awarded scholarship for academic performance',
  },
  {
    degree: 'Bachelor of Computer Applications',
    org: 'MIT World Peace University, Pune',
    dates: 'Jun 2018 – May 2021',
    note: 'CGPA 9.31',
  },
];

export function Education() {
  return (
    <section className="w-full px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
      <SectionHeading kicker="Academics" title="Education" />
      <DoubleRule />
      <div className="grid grid-cols-1 gap-10 pt-8 sm:grid-cols-2 lg:gap-16">
        {SCHOOLS.map((s) => (
          <div key={s.org} className="reveal-item">
            <h3 className="font-display text-xl font-bold text-brown dark:text-beige">
              {s.degree}
            </h3>
            <p className="mt-1 font-serif text-lg text-brown/80 dark:text-beige/80">{s.org}</p>
            <p className="mt-2 font-mono text-xs uppercase tracking-[0.15em] text-rust">
              {s.dates} &middot; {s.note}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
