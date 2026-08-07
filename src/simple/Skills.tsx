import { SectionHeading } from './SectionHeading';
import { SkillsWheel, type SkillCluster } from './SkillsWheel';
import {
  LanguagesIllustration,
  MachineLearningIllustration,
  DeepLearningIllustration,
  DataVizIllustration,
  DeploymentIllustration,
  DesignIllustration,
} from './skillsIllustrations';

const CLUSTERS: SkillCluster[] = [
  {
    label: 'Languages & Founda­tions',
    items: [
      'Python',
      'JavaScript',
      'Go',
      'SQL',
      'NoSQL',
      'HTML',
      'CSS',
      'Git',
      'Data Structures & Algorithms',
    ],
    Illustration: LanguagesIllustration,
  },
  {
    label: 'Machine Learning',
    items: [
      'Algorithms',
      'Feature Engineering',
      'Hyperparameter Tuning',
      'Model Optimization',
      'Gen AI',
      'RAG',
      'LLM',
    ],
    Illustration: MachineLearningIllustration,
  },
  {
    label: 'Deep Learning, NLP & Vision',
    items: [
      'TensorFlow',
      'Keras',
      'PyTorch',
      'CNNs',
      'RNNs',
      'Transformers',
      'NLTK',
      'spaCy',
      'HuggingFace',
      'OpenCV',
    ],
    Illustration: DeepLearningIllustration,
  },
  {
    label: 'Data & Visual­ization',
    items: ['Pandas', 'NumPy', 'Scikit-learn', 'Embedding Models', 'Vector Databases', 'Matplotlib', 'Seaborn', 'Plotly'],
    Illustration: DataVizIllustration,
  },
  {
    label: 'Deploy­ment & Cloud',
    items: ['Streamlit', 'Flask', 'FastAPI', 'AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'CI/CD Pipelines'],
    Illustration: DeploymentIllustration,
  },
  {
    label: 'Design & CMS',
    items: ['Adobe XD', 'Figma', 'WordPress', 'Odoo', 'Shopify', 'Wix'],
    Illustration: DesignIllustration,
  },
];

export function Skills() {
  return (
    <section className="w-full px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <SectionHeading kicker="Toolkit" title="Skills" />
      <SkillsWheel clusters={CLUSTERS} kicker="Toolkit" title="Skills" />
    </section>
  );
}
