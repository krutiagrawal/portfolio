import { SectionHeading } from './SectionHeading';

const CERTS = [
  { name: 'Machine Learning Specialization', org: 'Stanford & DeepLearning.AI' },
  { name: 'Microsoft Associate for Python Development', org: 'Microsoft' },
  { name: 'Full Stack Development', org: 'ITVedant' },
];

export function Certifications() {
  return (
    <section className="w-full px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
      <SectionHeading kicker="Recognition" title="Certifications" />
      <ul
        data-reveal-group="certifications"
        className="grid grid-cols-1 gap-8 border-t border-rust/15 pt-8 sm:grid-cols-3 lg:gap-12"
      >
        {CERTS.map((c, i) => (
          <li key={c.name} className="reveal-cert flex flex-col gap-1">
            <span className="reveal-stamp inline-block font-mono text-xs text-rust/70">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="font-display text-lg font-bold text-brown dark:text-beige">
              {c.name}
            </span>
            <span className="font-serif text-sm text-brown/60 dark:text-beige/60">{c.org}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
