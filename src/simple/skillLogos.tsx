import type { ComponentType, SVGProps } from 'react';
import {
  SiPython,
  SiJavascript,
  SiGo,
  SiPostgresql,
  SiHtml5,
  SiCss,
  SiGit,
  SiTensorflow,
  SiKeras,
  SiPytorch,
  SiHuggingface,
  SiOpencv,
  SiPandas,
  SiNumpy,
  SiScikitlearn,
  SiPlotly,
  SiStreamlit,
  SiFlask,
  SiFastapi,
  SiGooglecloud,
  SiDocker,
  SiKubernetes,
  SiFigma,
  SiWordpress,
  SiOdoo,
  SiShopify,
  SiWix,
} from 'react-icons/si';
import { TbBrandAws, TbBrandAzure, TbBrandAdobeXd } from 'react-icons/tb';
import { Binary, SlidersHorizontal, Settings2, Gauge, Sparkles, FileSearch, MessageSquareText } from 'lucide-react';

export type IconType = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Real brand marks for skill-cluster items (Skills.tsx `CLUSTERS[].items`),
 * keyed by the exact item string. Only actual branded tools/platforms get an
 * entry — conceptual/skill-area items (e.g. "RAG", "Feature Engineering",
 * "Data Structures & Algorithms") have no real logo and are intentionally
 * left out rather than given a generic stand-in icon; SkillsWheel filters
 * each cluster's items through this map and simply omits the ones with no
 * match. A few marks (AWS, Azure, Adobe XD) were dropped from Simple Icons
 * upstream over trademark concerns, so those three come from Tabler Icons
 * instead — same outline treatment as everything else once `strokeWidth`-
 * equivalent sizing is applied via the shared className.
 *
 * One deliberate exception: the "Machine Learning" cluster is entirely
 * concepts, not branded tools ("Hyperparameter Tuning" has no logo to give
 * it) — rather than leave that cluster's grid empty, it gets topic-relevant
 * `lucide-react` glyphs instead of a brand mark.
 */
export const SKILL_LOGOS: Record<string, IconType> = {
  Python: SiPython,
  JavaScript: SiJavascript,
  Go: SiGo,
  SQL: SiPostgresql,
  HTML: SiHtml5,
  CSS: SiCss,
  Git: SiGit,
  TensorFlow: SiTensorflow,
  Keras: SiKeras,
  PyTorch: SiPytorch,
  HuggingFace: SiHuggingface,
  OpenCV: SiOpencv,
  Pandas: SiPandas,
  NumPy: SiNumpy,
  'Scikit-learn': SiScikitlearn,
  Plotly: SiPlotly,
  Streamlit: SiStreamlit,
  Flask: SiFlask,
  FastAPI: SiFastapi,
  AWS: TbBrandAws,
  GCP: SiGooglecloud,
  Azure: TbBrandAzure,
  Docker: SiDocker,
  Kubernetes: SiKubernetes,
  'Adobe XD': TbBrandAdobeXd,
  Figma: SiFigma,
  WordPress: SiWordpress,
  Odoo: SiOdoo,
  Shopify: SiShopify,
  Wix: SiWix,

  // Machine Learning cluster — topic glyphs, not brand marks (see doc comment above).
  Algorithms: Binary,
  'Feature Engineering': SlidersHorizontal,
  'Hyperparameter Tuning': Settings2,
  'Model Optimization': Gauge,
  'Gen AI': Sparkles,
  RAG: FileSearch,
  LLM: MessageSquareText,
};
