interface AboutProps {
  onNavigate: (page: string) => void;
}

export default function About({ onNavigate }: AboutProps) {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 pt-16">
      <div className="bg-[#1E3A8A] text-white py-24">
        <div className="max-w-4xl mx-auto text-center px-6">
          <h1 className="text-5xl font-bold mb-6">About Bespoke IELTS</h1>
          <p className="text-xl leading-relaxed">
            Tired of stuck at 6.0 when you need 7.0 for work or study? Our clear, simple, logical teaching moves students from 5.0 to 6.0... then 6.0 to 7.0 and higher.
          </p>
        </div>
      </div>

      <section className="py-20 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-[#1E3A8A] dark:text-white text-center mb-12">
            Two stages — two different strategies
          </h2>
          <div className="grid md:grid-cols-2 gap-12">
            <div className="bg-white dark:bg-gray-700 p-8 rounded-xl shadow-lg">
              <h3 className="text-2xl font-bold text-teal-600 dark:text-teal-400 mb-4">
                Stage 1 → Band 6.0
              </h3>
              <p className="text-lg leading-relaxed text-gray-700 dark:text-gray-300">
                For speaking and writing, we start by removing counter-productive habits like direct translation from your first language or over-planning that wastes time. We then teach a clear, simple, logical structure that gets the basics right every time. This is often the key difference between a 5.5 and a 6.0 — no confusion, no wasted effort.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-700 p-8 rounded-xl shadow-lg">
              <h3 className="text-2xl font-bold text-teal-600 dark:text-teal-400 mb-4">
                Stage 2 → Band 7.0 and above
              </h3>
              <p className="text-lg leading-relaxed text-gray-700 dark:text-gray-300">
                Once the foundation is solid, we build a vocabulary bank of real, natural collocations used in the right context, fine-tune grammar to eliminate as many errors as possible (the real secret to high grammar scores, not complicated structures), and teach relevant topic development that's extended just enough. This control helps access the higher bands of 7.0 and up.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-[#1E3A8A] dark:text-white mb-12">
            Over 10 years of IELTS experience with thousands of candidates from many countries
          </h2>
          <p className="text-xl leading-relaxed max-w-3xl mx-auto text-gray-700 dark:text-gray-300">
            Our senior team has taught internationally, including intensive programs in Asia and Europe, helping thousands of students reach their required bands for university and travel plans.
          </p>
        </div>
      </section>

      <section className="py-20 bg-gray-50 dark:bg-gray-800">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-xl leading-relaxed text-gray-700 dark:text-gray-300">
            Every senior teacher has extensive marking experience across multiple high-stakes international English tests. This gives us a deep understanding of how the four full-band criteria are applied and how the final score is calculated — so we can show you, step by step, exactly what you need to do to reach your target.
          </p>
        </div>
      </section>

      <div className="bg-teal-600 py-16 text-center">
        <button
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            onNavigate('practice');
          }}
          className="bg-white text-teal-600 px-10 py-5 rounded-full text-xl font-bold hover:bg-gray-100 transition cursor-pointer"
        >
          Discover how in our free practice section.
        </button>
      </div>
    </div>
  );
}
