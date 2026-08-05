/** Swappable media slot for a project card — drop an <img>/<video> in here later. */
export function ProjectMedia({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div
      className={`flex aspect-video w-full items-center justify-center rounded-lg border border-dashed border-rust/40 bg-rust/5 ${className}`}
    >
      <span className="font-rajdhani text-xs uppercase tracking-[0.3em] text-rust/60">
        {label} &mdash; visuals coming soon
      </span>
    </div>
  );
}
