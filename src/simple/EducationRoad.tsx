export type Milestone = {
  degree: string;
  org: string;
  dates: string;
  note?: string;
};

const DEGREE_CLASS = 'font-display font-bold text-brown dark:text-beige text-sm sm:text-base lg:text-lg';
const ORG_CLASS = 'font-serif text-brown/80 dark:text-beige/80 text-xs sm:text-sm';
const META_CLASS = 'font-mono uppercase tracking-[0.15em] text-rust text-[9px] sm:text-[10px]';

/**
 * Label placement for each stop, as a percentage of the road image itself
 * (public/education/road-milestones.png, 1050x435 — cropped wide and short
 * around the road's actual content, no dead margin). Positions were read
 * directly off each pin's real location (grid-overlay + visual check
 * against the actual pixels, not guessed): tucked immediately beside its
 * pin, in the pocket of clear space nearest it, and checked to fall clear
 * of both the pin glyph and the road stroke itself — right of the
 * near/largest pin, above-left of the middle pin, right of the
 * far/smallest pin (which now has plenty of clear runway to its right,
 * unlike the tighter earlier crop). `stops` is read start-to-end along the
 * road, nearest/largest pin first, matching `DEPTH`.
 *
 * `left`/`top` only take effect at `sm:` and up, where labels are
 * `sm:absolute`. Below that, labels are `static` (stacked in normal flow
 * under the image) since this art's aspect ratio caps how tall — and so how
 * much text a beside-the-pin label can fit — the image can be on a narrow
 * phone width without itself overflowing; `maxWidthClass` (a `sm:` variant
 * only) matches, leaving mobile labels full-width instead of squeezed into
 * the same narrow column and overflowing into whatever section follows.
 */
const DEPTH = [
  { left: '33%', top: '58%', maxWidthClass: 'sm:max-w-[26%]' },
  { left: '27%', top: '10%', maxWidthClass: 'sm:max-w-[28%]' },
  { left: '72%', top: '6%', maxWidthClass: 'sm:max-w-[26%]' },
] as const;

/**
 * The Education illustration: the user's own road/milestones artwork
 * (assets/ChatGPT Image Aug 7, 2026, 12_17_43 AM.png), used as-is — the
 * source PNG's own alpha channel is already a precise, complete mask of
 * just the crisp line art (a few early attempts wrongly treated it as
 * unusable off a couple of mis-sampled pixels and instead re-derived alpha
 * from brightness, which is what actually caused the muddy-halo/broken-
 * outline problems in earlier rounds — re-deriving it was solving a problem
 * that didn't exist in the source). This file is a straight, unmodified
 * crop of the source: no alpha/color processing at all. Cropped from the
 * 1536x1024 source — which has far more empty canvas to the right of the
 * content than a tight crop would use — to 1050x435 (~2.4:1), wider and
 * shorter than a tight-content crop would be, without stretching/
 * distorting the art itself: the extra width is real empty source canvas,
 * not a resize.
 */
export function EducationRoad({ stops }: { stops: Milestone[] }) {
  return (
    <div data-reveal-group="education-road" className="reveal-item relative pt-6 sm:pt-8">
      <div className="relative block w-full sm:inline-block sm:w-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/education/road-milestones.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="block h-auto w-full max-w-[440px] select-none sm:w-[560px] sm:max-w-none lg:w-[72vw] lg:max-w-[1600px]"
        />

        {stops.map((s, i) => {
          const d = DEPTH[i];
          if (!d) return null;
          return (
            <div
              key={s.degree}
              className={`reveal-bullet static mb-5 flex max-w-full flex-col gap-0.5 last:mb-0 sm:absolute sm:mb-0 ${d.maxWidthClass}`}
              style={{ left: d.left, top: d.top }}
            >
              <h3 className={DEGREE_CLASS}>{s.degree}</h3>
              <p className={ORG_CLASS}>{s.org}</p>
              <p className={META_CLASS}>
                {s.dates}
                {s.note ? <> &middot; {s.note}</> : null}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
