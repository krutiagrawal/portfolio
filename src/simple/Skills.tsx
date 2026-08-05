import { SectionHeading } from './SectionHeading';

const GROUPS = [
  { label: 'Programming Languages', items: ['Python', 'SQL', 'JavaScript', 'HTML', 'CSS'] },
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
  { label: 'Deep Learning', items: ['TensorFlow', 'Keras', 'PyTorch', 'CNNs', 'RNNs', 'Transformers'] },
  {
    label: 'Data Manipulation & Analysis',
    items: ['Pandas', 'NumPy', 'Scikit-learn', 'Embedding Models', 'Vector Databases'],
  },
  { label: 'Data Visualization', items: ['Matplotlib', 'Seaborn', 'Plotly'] },
  { label: 'NLP & Computer Vision', items: ['NLTK', 'spaCy', 'HuggingFace', 'OpenCV'] },
  { label: 'Model Deployment', items: ['Streamlit', 'Flask', 'FastAPI'] },
  { label: 'Cloud & MLOps', items: ['AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'CI/CD Pipelines'] },
  { label: 'UI/UX & CMS', items: ['Adobe XD', 'Figma', 'WordPress', 'Odoo', 'Shopify', 'Wix'] },
  { label: 'Other', items: ['Git', 'Data Structures & Algorithms'] },
];

export function Skills() {
  return (
    <section className="w-full px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <SectionHeading kicker="Toolkit" title="Skills" />
      <div className="reveal-item grid grid-cols-1 gap-x-10 gap-y-10 border-t border-rust/15 pt-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-16 xl:grid-cols-4">
        {GROUPS.map((g) => (
          <div key={g.label}>
            <h3 className="font-rajdhani text-xs font-bold uppercase tracking-[0.25em] text-brown/60 dark:text-beige/60">
              {g.label}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {g.items.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-rust/30 px-3 py-1 font-rajdhani text-xs font-semibold text-brown dark:text-beige"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
