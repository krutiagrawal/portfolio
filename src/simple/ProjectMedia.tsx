import { BrowserFrame, PhoneFrame } from './DeviceFrame';

/** Media slot for a project card — shows the project's first image in its device frame once one exists, else a placeholder. */
export function ProjectMedia({
  label,
  src,
  frame = 'browser',
  className = '',
}: {
  label: string;
  src?: string;
  frame?: 'browser' | 'phone';
  className?: string;
}) {
  const Frame = frame === 'phone' ? PhoneFrame : BrowserFrame;
  return (
    <figure className={`reveal-parallax-media ${className}`}>
      {/* reveal-media drives a clip-path curtain wipe (ScrollReveal.tsx) — targets
          this wrapping div so the reveal keeps working regardless of what's inside.
          A fixed height (not aspect-video) because a portrait PhoneFrame and a
          landscape BrowserFrame need very different shapes — sizing the frame off
          a percentage height chain (h-full down through several nested divs) is
          exactly what silently collapsed the phone frame to a sliver before;
          driving everything off an explicit width instead has no such chain. */}
      <div className="reveal-media flex h-56 w-full items-center justify-center sm:h-80 lg:h-96">
        {src ? (
          <Frame className={frame === 'phone' ? 'w-32 sm:w-44' : 'w-full max-w-lg'}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={label} className="h-auto w-full object-cover" />
          </Frame>
        ) : (
          <div className="flex h-full w-full items-center justify-center border border-dashed border-rust/40 bg-rust/5">
            <span className="font-rajdhani text-xs uppercase tracking-[0.3em] text-rust/60">
              Visuals coming soon
            </span>
          </div>
        )}
      </div>
      <figcaption className="mt-2 border-t border-rust/15 pt-2 font-rajdhani text-[0.65rem] uppercase tracking-[0.25em] text-brown/50 dark:text-beige/50">
        Fig. &mdash; {label}
      </figcaption>
    </figure>
  );
}
