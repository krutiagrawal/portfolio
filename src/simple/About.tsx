import { SectionHeading } from './SectionHeading';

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
              src="/about-portrait.jpg"
              alt="Portrait of Kruti Agrawal"
              className="h-full w-full object-contain object-center"
            />
          </div>
          <figcaption className="mt-2 border-t border-rust/15 pt-2 font-rajdhani text-[0.65rem] uppercase tracking-[0.25em] text-brown/50 dark:text-beige/50">
            Fig. &mdash; Kruti Agrawal, Pune
          </figcaption>
        </figure>

        <div className="reveal-item">
          <p className="font-serif text-[1.05rem] leading-relaxed text-brown/90 first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:font-black first-letter:leading-[0.8] first-letter:text-rust dark:text-beige/90">
            Building intelligent systems is what gets me up in the morning. I&rsquo;m an AI developer
            based in Pune with hands-on experience across machine learning, data preprocessing, and
            model optimization &mdash; working primarily in Python, SQL, and today&rsquo;s leading AI
            frameworks.
          </p>
          <p className="mt-4 font-serif text-[1.05rem] leading-relaxed text-brown/90 dark:text-beige/90">
            The path here wasn&rsquo;t a straight line: I started out as a developer at Midfin
            Systems, moved into ML workflows and automation as an AI intern at Corizo, and now work
            as an AI Engineer at Synthesys Solutions, building everything from RAG chatbots to a
            multi-tenant CRM real teams use daily. Somewhere in between I picked up a Master&rsquo;s
            in Computer Applications from SRM Institute of Science and Technology, graduating on a
            merit scholarship.
          </p>
          <p className="mt-4 font-serif text-[1.05rem] leading-relaxed text-brown/90 dark:text-beige/90">
            Outside client work, I&rsquo;m the founder of ARTH, a platform built to make tree-planting
            simple and trackable, and I&rsquo;ve built FactoryShield, an ERP dashboard that helps a
            third-party inspection company certify construction machinery to government standards. I
            care less about impressive demos and more about systems that hold up in the real world
            &mdash; and when I&rsquo;m away from the keyboard, I&rsquo;m usually reading, which
            probably says more about my bookshelf than anything else here.
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rust/15 pt-6 sm:grid-cols-3">
            <div>
              <dt className="font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-rust">Based</dt>
              <dd className="mt-1 font-rajdhani text-sm text-brown/80 dark:text-beige/80">Pune, India</dd>
            </div>
            <div>
              <dt className="font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-rust">Focus</dt>
              <dd className="mt-1 font-rajdhani text-sm text-brown/80 dark:text-beige/80">AI Systems &amp; Applied ML</dd>
            </div>
            <div>
              <dt className="font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-rust">Currently</dt>
              <dd className="mt-1 font-rajdhani text-sm text-brown/80 dark:text-beige/80">AI Engineer, Synthesys Solutions</dd>
            </div>
            <div>
              <dt className="font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-rust">Founder</dt>
              <dd className="mt-1 font-rajdhani text-sm text-brown/80 dark:text-beige/80">ARTH</dd>
            </div>
            <div>
              <dt className="font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-rust">Education</dt>
              <dd className="mt-1 font-rajdhani text-sm text-brown/80 dark:text-beige/80">MCA, SRM Institute &middot; 9.74 CGPA</dd>
            </div>
            <div>
              <dt className="font-rajdhani text-[0.65rem] font-semibold uppercase tracking-[0.25em] text-rust">Building since</dt>
              <dd className="mt-1 font-rajdhani text-sm text-brown/80 dark:text-beige/80">2022</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
