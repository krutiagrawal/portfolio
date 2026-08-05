const PROJECTS = [
  {
    name: 'Stock Price Prediction Application',
    tech: 'Python, TensorFlow, GCN & LSTM, API Integration, Scikit-learn, Streamlit',
  },
  {
    name: 'LLM Chatbot',
    tech: 'Python, Hugging Face, Streamlit, Prompt Engineering, Tokenization, RAG, Model Fine-Tuning',
  },
  {
    name: 'Music Recommendation System',
    tech: 'Python, TensorFlow, Neural Networks, Collaborative & Content-Based Filtering, Cosine Similarity',
  },
];

export function OtherProjects() {
  return (
    <section className="w-full px-4 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24">
      <div className="reveal-item mb-6 flex items-center gap-3">
        <span className="h-px w-8 bg-rust/50" aria-hidden />
        <p className="font-rajdhani text-xs font-semibold uppercase tracking-[0.35em] text-rust">
          In Brief &mdash; More Projects
        </p>
      </div>
      <div
        data-reveal-group="other-projects"
        className="grid grid-cols-1 gap-x-10 gap-y-8 border-t border-rust/15 pt-8 sm:grid-cols-2 lg:grid-cols-3"
      >
        {PROJECTS.map((p) => (
          <div key={p.name} className="reveal-card border-l-2 border-rust/30 pl-5">
            <h3 className="font-display text-lg font-bold text-brown dark:text-beige">
              {p.name}
            </h3>
            <p className="mt-2 font-serif text-sm leading-relaxed text-brown/60 dark:text-beige/60">
              {p.tech}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
