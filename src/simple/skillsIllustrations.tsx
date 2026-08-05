import type { SVGProps } from 'react';

/**
 * One hand-drawn line-art sketch per skill cluster (Skills.tsx / SkillsWheel.tsx).
 * Every stroke element carries `pathLength={1}` so SkillsWheel can animate a
 * uniform stroke-dashoffset "draw-on" regardless of each shape's real length.
 */
type IllustrationProps = SVGProps<SVGSVGElement>;

const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

/** Languages & Foundations — a hand tying a rope ladder, rung by rung. */
export function LanguagesIllustration(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 300 300" {...props}>
      <path className="illustration-line" pathLength={1} d="M105 20 C95 90 95 210 105 280" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M195 20 C205 90 205 210 195 280" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="105" y1="80" x2="195" y2="80" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="105" y1="140" x2="195" y2="140" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="105" y1="200" x2="195" y2="200" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="105" y1="255" x2="195" y2="255" {...strokeProps} />
      <path
        className="illustration-line"
        pathLength={1}
        d="M150 18 C130 8 116 16 112 30 C108 44 120 54 136 48 C130 60 140 70 152 64"
        {...strokeProps}
      />
      <path
        className="illustration-line"
        pathLength={1}
        d="M60 40 C68 24 86 16 104 22 C98 14 100 4 110 2"
        {...strokeProps}
      />
    </svg>
  );
}

/** Machine Learning — a gardener pruning a bonsai shaped like a decision tree. */
export function MachineLearningIllustration(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 300 300" {...props}>
      <path className="illustration-line" pathLength={1} d="M150 280 L150 190" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M150 190 L100 130" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M150 190 L200 130" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M100 130 L70 80" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M100 130 L118 75" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M200 130 L182 75" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M200 130 L232 90" {...strokeProps} />
      <circle className="illustration-line" pathLength={1} cx="70" cy="72" r="8" {...strokeProps} />
      <circle className="illustration-line" pathLength={1} cx="118" cy="66" r="8" {...strokeProps} />
      <circle className="illustration-line" pathLength={1} cx="182" cy="66" r="8" {...strokeProps} />
      <circle className="illustration-line" pathLength={1} cx="232" cy="82" r="8" {...strokeProps} />
      <path
        className="illustration-line"
        pathLength={1}
        d="M120 260 C130 240 170 240 180 260 C170 275 130 275 120 260 Z"
        {...strokeProps}
      />
      <path
        className="illustration-line"
        pathLength={1}
        d="M225 95 L258 68 M258 68 L246 60 M258 68 L252 82"
        {...strokeProps}
      />
      <path className="illustration-line" pathLength={1} d="M212 106 L226 118 M222 100 L232 114" {...strokeProps} />
    </svg>
  );
}

/** Deep Learning, NLP & Vision — an eye refracting a sentence through a kaleidoscope. */
export function DeepLearningIllustration(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 300 300" {...props}>
      <path
        className="illustration-line"
        pathLength={1}
        d="M40 150 C75 100 145 100 180 150 C145 200 75 200 40 150 Z"
        {...strokeProps}
      />
      <circle className="illustration-line" pathLength={1} cx="110" cy="150" r="26" {...strokeProps} />
      <circle className="illustration-line" pathLength={1} cx="110" cy="150" r="8" fill="currentColor" stroke="none" />
      <path className="illustration-line" pathLength={1} d="M180 150 L230 95" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M180 150 L235 150" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M180 150 L230 205" {...strokeProps} />
      <rect className="illustration-line" pathLength={1} x="215" y="80" width="30" height="18" rx="3" {...strokeProps} />
      <rect className="illustration-line" pathLength={1} x="225" y="140" width="30" height="18" rx="3" {...strokeProps} />
      <rect className="illustration-line" pathLength={1} x="215" y="198" width="30" height="18" rx="3" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M245 89 C265 105 265 145 255 149" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M255 158 C265 170 265 195 245 207" {...strokeProps} />
    </svg>
  );
}

/** Data & Visualization — a lighthouse sweeping the sea into a bar-chart shoreline. */
export function DataVizIllustration(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 300 300" {...props}>
      <path className="illustration-line" pathLength={1} d="M120 260 L135 100 L165 100 L180 260 Z" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="128" y1="180" x2="172" y2="180" {...strokeProps} />
      <rect className="illustration-line" pathLength={1} x="128" y="80" width="44" height="20" rx="2" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M172 88 L250 55" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M172 96 L250 130" {...strokeProps} />
      <path
        className="illustration-line"
        pathLength={1}
        d="M20 220 C50 205 70 230 100 215 C130 200 150 225 180 210"
        {...strokeProps}
      />
      <circle className="illustration-line" pathLength={1} cx="55" cy="216" r="4" fill="currentColor" stroke="none" />
      <circle className="illustration-line" pathLength={1} cx="95" cy="212" r="4" fill="currentColor" stroke="none" />
      <circle className="illustration-line" pathLength={1} cx="140" cy="214" r="4" fill="currentColor" stroke="none" />
      <line className="illustration-line" pathLength={1} x1="200" y1="260" x2="200" y2="225" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="220" y1="260" x2="220" y2="205" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="240" y1="260" x2="240" y2="235" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="260" y1="260" x2="260" y2="190" {...strokeProps} />
    </svg>
  );
}

/** Deployment & Cloud — a crate hitching a ride on a paper airplane into a cloud mailbox. */
export function DeploymentIllustration(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 300 300" {...props}>
      <rect className="illustration-line" pathLength={1} x="40" y="150" width="70" height="60" rx="2" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="40" y1="175" x2="110" y2="175" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="75" y1="150" x2="75" y2="210" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M110 180 L200 150 L150 210 Z" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M150 210 L110 180 L200 150" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M60 150 C60 100 100 130 90 100" {...strokeProps} />
      <path
        className="illustration-line"
        pathLength={1}
        d="M215 100 C205 78 225 62 245 70 C250 50 280 50 288 72 C305 74 305 100 288 104 L222 104 C210 104 210 100 215 100 Z"
        {...strokeProps}
      />
      <rect className="illustration-line" pathLength={1} x="240" y="104" width="26" height="14" rx="2" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M200 150 C215 135 225 120 226 105" {...strokeProps} />
    </svg>
  );
}

/** Design & CMS — sketching a wireframe over dressed storefront mannequins. */
export function DesignIllustration(props: IllustrationProps) {
  return (
    <svg viewBox="0 0 300 300" {...props}>
      <rect className="illustration-line" pathLength={1} x="30" y="40" width="240" height="220" rx="4" {...strokeProps} />
      <circle className="illustration-line" pathLength={1} cx="100" cy="140" r="22" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M70 240 C70 195 130 195 130 240" {...strokeProps} />
      <circle className="illustration-line" pathLength={1} cx="190" cy="150" r="18" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M165 240 C165 205 215 205 215 240" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M50 60 L70 60 M50 60 L50 80" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M250 60 L230 60 M250 60 L250 80" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M50 240 L70 240 M50 240 L50 220" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="150" y1="55" x2="150" y2="70" strokeDasharray="6 6" {...strokeProps} />
      <line className="illustration-line" pathLength={1} x1="55" y1="150" x2="70" y2="150" strokeDasharray="6 6" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M225 210 L255 180 L262 187 L232 217 Z" {...strokeProps} />
      <path className="illustration-line" pathLength={1} d="M255 180 L262 187" {...strokeProps} />
    </svg>
  );
}
