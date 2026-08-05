const LINKS = [
  { label: 'Email', value: 'krutia85@gmail.com', href: 'mailto:krutia85@gmail.com' },
  { label: 'Phone', value: '+91 7974627516', href: 'tel:+917974627516' },
  { label: 'LinkedIn', value: 'linkedin.com/in/krutiagr', href: 'https://linkedin.com/in/krutiagr' },
  { label: 'GitHub', value: 'github.com/krutiagrawal', href: 'https://github.com/krutiagrawal' },
];

export function Footer() {
  return (
    <footer
      id="contact"
      className="w-full border-t border-rust/25 px-4 py-14 sm:px-8 lg:px-12"
    >
      <div className="reveal-item flex flex-col items-center gap-10 text-center">
        <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.35em] text-rust">
          Get in Touch
        </p>

        <div className="grid w-full grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 sm:gap-x-10">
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
              <span className="font-serif text-sm text-brown transition-colors duration-300 group-hover:text-rust dark:text-beige dark:group-hover:text-rust">
                {l.value}
              </span>
            </a>
          ))}
        </div>

        <div className="mt-2 h-px w-24 bg-rust/40" />
        <p className="font-rajdhani text-[0.65rem] uppercase tracking-[0.3em] text-brown/40 dark:text-beige/40">
          Kruti Agrawal &middot; कृति अग्रवाल
        </p>
      </div>
    </footer>
  );
}
