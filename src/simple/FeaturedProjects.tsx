import { SectionHeading } from './SectionHeading';
import { ProjectMedia } from './ProjectMedia';

interface Project {
  name: string;
  role: string;
  year: string;
  description: string;
  tech: string;
}

const PROJECTS: Project[] = [
  {
    name: 'ARTH — Website',
    role: 'Founder',
    year: '2025',
    description:
      'ARTH is a platform I founded to make tree-planting simple, personal, and trackable. Users can pledge to plant trees, log their plantings, and build a visible record of their environmental impact over time — turning a one-off good deed into an ongoing habit.',
    tech: 'Tech stack — add yours',
  },
  {
    name: 'ARTH — Mobile App',
    role: 'Founder',
    year: '2025',
    description:
      'The native mobile companion to ARTH, bringing the same tree-pledging and tracking experience to phones — built so logging a new tree takes seconds, not a sit-down session.',
    tech: 'Tech stack — add yours',
  },
  {
    name: 'FactoryShield',
    role: 'Role — add yours',
    year: '2025',
    description:
      'An ERP dashboard built for a company performing third-party inspections of construction machinery — cranes and similar heavy equipment — and issuing the government-mandated certificates that keep them legally operational. The system manages inspection scheduling, records, and certificate issuance in one place.',
    tech: 'Tech stack — add yours',
  },
];

export function FeaturedProjects() {
  return (
    <section id="projects" className="w-full px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <SectionHeading kicker="Featured Work" title="Projects" />

      <div className="flex flex-col divide-y divide-rust/15 border-t border-rust/15">
        {PROJECTS.map((p, i) => (
          <article
            key={p.name}
            data-reveal-group={`project-${i}`}
            className="reveal-item grid grid-cols-1 items-center gap-8 py-14 first:pt-8 lg:grid-cols-2 lg:gap-16 lg:py-20"
          >
            <div className={`reveal-parallax-text ${i % 2 === 1 ? 'lg:order-2' : ''}`}>
              <p className="reveal-stamp font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-rust">
                Exhibit No. {String(i + 1).padStart(2, '0')} &middot; {p.role} &middot; {p.year}
              </p>
              <h3 className="mt-2 font-display text-3xl font-black leading-tight text-brown dark:text-beige sm:text-4xl">
                {p.name}
              </h3>
              <p className="mt-4 font-serif text-lg leading-relaxed text-brown/85 dark:text-beige/85">
                {p.description}
              </p>
              <p className="mt-3 font-rajdhani text-xs italic tracking-wide text-brown/50 dark:text-beige/50">
                {p.tech}
              </p>
            </div>
            <ProjectMedia label={p.name} className={i % 2 === 1 ? 'lg:order-1' : ''} />
          </article>
        ))}
      </div>
    </section>
  );
}
