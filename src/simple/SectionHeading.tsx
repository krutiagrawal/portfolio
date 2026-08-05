export function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="reveal-item mb-10 flex flex-col items-start">
      <p className="mb-1 font-rajdhani text-xs font-semibold uppercase tracking-[0.35em] text-rust">
        {kicker}
      </p>
      <h2 className="font-rajdhani text-3xl font-bold uppercase tracking-wide text-brown dark:text-beige sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      <span className="reveal-underline mt-4 block h-[3px] w-20 origin-left scale-x-0 bg-rust sm:w-24" />
    </div>
  );
}
