import { SkillsWheel, type SkillCluster } from './SkillsWheel';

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
  },
  {
    label: 'Data & Visual­ization',
    items: ['Pandas', 'NumPy', 'Scikit-learn', 'Embedding Models', 'Vector Databases', 'Matplotlib', 'Seaborn', 'Plotly'],
  },
  {
    label: 'Deploy­ment & Cloud',
    items: ['Streamlit', 'Flask', 'FastAPI', 'AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'CI/CD Pipelines'],
  },
  {
    label: 'Design & CMS',
    items: ['Adobe XD', 'Figma', 'WordPress', 'Odoo', 'Shopify', 'Wix'],
  },
];

export function Skills() {
  return (
    <section id="skills" className="w-full px-4 pt-4 pb-16 sm:px-8 sm:pt-6 sm:pb-20 lg:px-12 lg:pt-8 lg:pb-24">
      <SkillsWheel clusters={CLUSTERS} kicker="Toolkit" title="Skills" />
    </section>
  );
}
