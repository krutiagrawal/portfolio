import { SectionHeading } from './SectionHeading';
import { ABOUT } from '@/data/profile';

export function About() {
  return (
    <section id="about" className="w-full border-t border-rust/25 px-4 pt-8 pb-16 sm:px-8 sm:pt-10 sm:pb-20 lg:px-12 lg:pt-12 lg:pb-24">
      <SectionHeading kicker="Profile" title="About" />
      <p className="reveal-item mb-6 border-b border-rust/15 pb-6 font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-brown/50 dark:text-beige/50">
        By Kruti Agrawal &middot; Staff Writer, AI &amp; Applied Systems Desk
      </p>

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[340px_1fr] lg:gap-16">
        <figure className="reveal-item mx-auto w-full max-w-[340px] lg:mx-0">
          <div className="aspect-[1023/1537] border border-rust/40 bg-beige p-2 dark:bg-brown">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ABOUT.portrait}
              alt="Portrait of Kruti Agrawal"
              className="h-full w-full object-contain object-center"
            />
          </div>
          <figcaption className="mt-2 border-t border-rust/15 pt-2 font-rajdhani text-[0.65rem] uppercase tracking-[0.25em] text-brown/50 dark:text-beige/50">
            Fig. {ABOUT.caption}
          </figcaption>
        </figure>

        <div className="reveal-item">
          {ABOUT.paragraphs.map((text, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? 'font-serif text-[1.05rem] leading-relaxed text-brown/90 first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:font-black first-letter:leading-[0.8] first-letter:text-rust dark:text-beige/90'
                  : 'mt-4 font-serif text-[1.05rem] leading-relaxed text-brown/90 dark:text-beige/90'
              }
            >
              {text}
            </p>
          ))}

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rust/15 pt-6 sm:grid-cols-3">
            {ABOUT.facts.map(([label, value]) => (
              <div key={label}>
                <dt className="font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-rust">{label}</dt>
                <dd className="mt-1 font-rajdhani text-sm text-brown/80 dark:text-beige/80">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
