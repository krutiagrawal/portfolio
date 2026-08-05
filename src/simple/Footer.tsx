import { DoubleRule } from './DoubleRule';

const LINKS = [
  { label: 'Email', value: 'krutia85@gmail.com', href: 'mailto:krutia85@gmail.com' },
  { label: 'Phone', value: '+91 7974627516', href: 'tel:+917974627516' },
  { label: 'LinkedIn', value: 'linkedin.com/in/krutiagr', href: 'https://linkedin.com/in/krutiagr' },
  { label: 'GitHub', value: 'github.com/krutiagrawal', href: 'https://github.com/krutiagrawal' },
];

export function Footer() {
  return (
    <footer id="contact" className="w-full px-4 pb-10 pt-16 sm:px-8 lg:px-12">
      <DoubleRule />

      <div className="reveal-item flex flex-col items-center gap-10 py-14 text-center">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-rust/50" aria-hidden />
          <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.35em] text-rust">
            Letters &amp; Enquiries
          </p>
          <span className="h-px w-8 bg-rust/50" aria-hidden />
        </div>

        <div className="grid w-full max-w-3xl grid-cols-2 gap-x-6 gap-y-10 border border-rust/20 px-6 py-10 sm:grid-cols-4 sm:gap-x-10">
          {LINKS.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target={l.href.startsWith('http') ? '_blank' : undefined}
              rel={l.href.startsWith('http') ? 'noreferrer' : undefined}
              className="group flex flex-col items-center"
            >
              <span className="font-rajdhani text-[0.65rem] uppercase tracking-[0.3em] text-brown/50 dark:text-beige/50">
                {l.label}
              </span>
              <span className="mt-1 font-serif text-sm text-brown transition-colors duration-300 group-hover:text-rust dark:text-beige dark:group-hover:text-rust">
                {l.value}
              </span>
            </a>
          ))}
        </div>
      </div>

      <div className="reveal-item flex flex-col items-center gap-2 border-t border-rust/25 pt-8 text-center">
        <p className="font-display text-lg font-black uppercase tracking-wide text-rust">
          Kruti Agrawal &middot; कृति अग्रवाल
        </p>
        <p className="font-rajdhani text-[0.65rem] uppercase tracking-[0.3em] text-brown/40 dark:text-beige/40">
          Vol. I &middot; No. 01 &middot; Pune Edition &middot; Printed {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  );
}
