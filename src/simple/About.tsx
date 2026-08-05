import { SectionHeading } from './SectionHeading';

export function About() {
  return (
    <section id="about" className="w-full px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <SectionHeading kicker="Profile" title="About" />
      <p className="reveal-item mb-6 border-b border-rust/15 pb-6 font-rajdhani text-xs font-semibold uppercase tracking-[0.3em] text-brown/50 dark:text-beige/50">
        By Kruti Agrawal &middot; Staff Writer, AI &amp; Applied Systems Desk
      </p>
      <p className="reveal-item columns-1 gap-10 font-serif text-[1.05rem] leading-relaxed text-brown/90 first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:font-black first-letter:leading-[0.8] first-letter:text-rust dark:text-beige/90 sm:columns-2 lg:columns-3 lg:gap-16">
        Building intelligent systems is what gets me up in the morning. I&rsquo;m an AI developer
        based in Pune with hands-on experience across machine learning, data preprocessing, and
        model optimization &mdash; working primarily in Python, SQL, and today&rsquo;s leading AI
        frameworks. Outside client work, I&rsquo;m the founder of ARTH, a platform built to make
        tree-planting simple and trackable, and I&rsquo;ve built FactoryShield, an ERP dashboard
        that helps a third-party inspection company certify construction machinery to government
        standards. I care less about impressive demos and more about systems that hold up in the
        real world.
      </p>
    </section>
  );
}
