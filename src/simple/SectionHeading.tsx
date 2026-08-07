export function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="reveal-item mb-10 flex flex-col items-start">
      <div className="mb-3 flex items-center gap-3">
        <span className="h-px w-8 bg-rust/50" aria-hidden />
        <p className="reveal-kicker font-rajdhani text-xs font-semibold uppercase tracking-[0.35em] text-rust">
          {kicker}
        </p>
      </div>
      <h2 className="font-display text-4xl font-black uppercase tracking-tight text-brown dark:text-beige sm:text-5xl lg:text-6xl">
        <span className="reveal-title-strike relative inline-flex items-baseline" role="text">
          <span className="sr-only">{title}</span>
          <span aria-hidden="true">
            {Array.from(title).map((char, i) => (
              <span key={i} className="reveal-char inline-block">
                {char === ' ' ? ' ' : char}
              </span>
            ))}
          </span>
          <span aria-hidden="true" className="reveal-caret ml-1 inline-block h-[0.8em] w-[3px] translate-y-[0.06em] bg-rust" />
        </span>
      </h2>
      <div className="mt-4 flex w-20 flex-col gap-[3px] sm:w-24">
        <span className="reveal-underline h-[3px] w-full origin-left scale-x-0 bg-rust" />
        <span className="h-px w-full bg-rust/50" />
      </div>
    </div>
  );
}
