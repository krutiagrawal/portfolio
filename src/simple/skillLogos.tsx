import type { ComponentType, SVGProps } from 'react';
import {
  SiPython,
  SiJavascript,
  SiTypescript,
  SiGo,
  SiPostgresql,
  SiMongodb,
  SiGit,
  SiGithubactions,
  SiTensorflow,
  SiPytorch,
  SiHuggingface,
  SiOllama,
  SiElasticsearch,
  SiOpencv,
  SiPandas,
  SiNumpy,
  SiScikitlearn,
  SiReact,
  SiNextdotjs,
  SiNodedotjs,
  SiFlask,
  SiFastapi,
  SiDocker,
} from 'react-icons/si';
import { TbBrandAws, TbBrandReactNative } from 'react-icons/tb';
import { BrainCircuit, Database, Drama, FileSearch, MessageSquareText, Network, SlidersHorizontal, Sparkles } from 'lucide-react';

export type IconType = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Marks for the skill items in `SKILL_CLUSTERS` (src/data/profile.ts), keyed by the
 * exact item string. SkillsWheel filters each cluster's items through this map and
 * simply omits the ones with no entry, so an item without a mark is fine.
 *
 * Real brand marks wherever the tool has one. AWS comes from Tabler Icons because
 * Simple Icons dropped it upstream over trademark concerns. The concept items that
 * the GenAI / ML clusters are built from ("RAG", "Embedding Models", ...) have no logo
 * to give, so they get topic-relevant `lucide-react` glyphs instead of leaving those
 * clusters' grids thin. Playwright has no mark in the icon sets, so it uses a
 * theatre-masks glyph (a nod to its name).
 */
export const SKILL_LOGOS: Record<string, IconType> = {
  // Languages
  Python: SiPython,
  TypeScript: SiTypescript,
  JavaScript: SiJavascript,
  Go: SiGo,
  SQL: SiPostgresql,

  // GenAI & LLMs
  LLM: MessageSquareText,
  'Gen AI': Sparkles,
  RAG: FileSearch,
  'Embedding Models': Network,
  'Vector Databases': Database,
  HuggingFace: SiHuggingface,
  Transformers: BrainCircuit,
  Ollama: SiOllama,
  Elasticsearch: SiElasticsearch,

  // ML & Vision
  PyTorch: SiPytorch,
  TensorFlow: SiTensorflow,
  'Scikit-learn': SiScikitlearn,
  OpenCV: SiOpencv,
  'Feature Engineering': SlidersHorizontal,

  // Data
  Pandas: SiPandas,
  NumPy: SiNumpy,
  PostgreSQL: SiPostgresql,
  MongoDB: SiMongodb,

  // Web & Backend
  React: SiReact,
  'Next.js': SiNextdotjs,
  'React Native': TbBrandReactNative,
  FastAPI: SiFastapi,
  Flask: SiFlask,
  'Node.js': SiNodedotjs,
  Playwright: Drama,

  // Cloud & DevOps
  AWS: TbBrandAws,
  Docker: SiDocker,
  'CI/CD': SiGithubactions,
  Git: SiGit,
};
