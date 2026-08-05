/**
 * The classic newspaper masthead/section-break divider: a heavy rule stacked
 * on a hairline. `variant="scroll"` (default) draws itself in via GSAP
 * ScrollTrigger (see ScrollReveal.tsx) as it enters the viewport; pass
 * `variant="instant"` for above-the-fold placements (e.g. inside Masthead)
 * that should already read as "drawn" on first paint.
 */
export function DoubleRule({
  className = '',
  variant = 'scroll',
}: {
  className?: string;
  variant?: 'scroll' | 'instant';
}) {
  if (variant === 'instant') {
    return (
      <div className={`flex w-full flex-col gap-[3px] ${className}`}>
        <div className="h-[3px] w-full bg-rust" />
        <div className="h-px w-full bg-rust/50" />
      </div>
    );
  }

  return (
    <div className={`reveal-rule flex w-full flex-col gap-[3px] ${className}`}>
      <div className="reveal-rule-bar h-[3px] w-full origin-left bg-rust" />
      <div className="reveal-rule-hairline h-px w-full origin-left bg-rust/50" />
    </div>
  );
}
