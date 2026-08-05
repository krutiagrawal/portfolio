/** Swappable media slot for a project card — drop an <img>/<video> in here later. */
export function ProjectMedia({ label, className = '' }: { label: string; className?: string }) {
  return (
    <figure className={`reveal-parallax-media ${className}`}>
      {/* reveal-media drives a clip-path curtain wipe (ScrollReveal.tsx) — targets
          this wrapping div rather than any image, so the same reveal keeps working
          unchanged once a real <img>/<video> replaces the placeholder below. */}
      <div className="reveal-media flex aspect-video w-full items-center justify-center border border-dashed border-rust/40 bg-rust/5">
        <span className="font-rajdhani text-xs uppercase tracking-[0.3em] text-rust/60">
          Visuals coming soon
        </span>
      </div>
      <figcaption className="mt-2 border-t border-rust/15 pt-2 font-rajdhani text-[0.65rem] uppercase tracking-[0.25em] text-brown/50 dark:text-beige/50">
        Fig. &mdash; {label}
      </figcaption>
    </figure>
  );
}
