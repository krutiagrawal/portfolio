import type { SVGProps } from 'react';
import { Code2, BrainCircuit, Network, BarChart3, CloudCog, Palette } from 'lucide-react';

/**
 * One recognizable icon per skill cluster (Skills.tsx / SkillsWheel.tsx),
 * sourced from lucide-react (MIT) rather than drawn by hand, so each cluster
 * reads instantly instead of needing to be decoded. Thin strokeWidth keeps
 * them consistent with the site's monochrome line-art look.
 */
type IllustrationProps = SVGProps<SVGSVGElement>;

/** Languages & Foundations */
export function LanguagesIllustration(props: IllustrationProps) {
  return <Code2 strokeWidth={1.5} {...props} />;
}

/** Machine Learning */
export function MachineLearningIllustration(props: IllustrationProps) {
  return <BrainCircuit strokeWidth={1.5} {...props} />;
}

/** Deep Learning, NLP & Vision */
export function DeepLearningIllustration(props: IllustrationProps) {
  return <Network strokeWidth={1.5} {...props} />;
}

/** Data & Visualization */
export function DataVizIllustration(props: IllustrationProps) {
  return <BarChart3 strokeWidth={1.5} {...props} />;
}

/** Deployment & Cloud */
export function DeploymentIllustration(props: IllustrationProps) {
  return <CloudCog strokeWidth={1.5} {...props} />;
}

/** Design & CMS */
export function DesignIllustration(props: IllustrationProps) {
  return <Palette strokeWidth={1.5} {...props} />;
}
