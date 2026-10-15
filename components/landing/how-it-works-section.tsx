export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-24 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl font-display font-bold mb-4">
            how it works.
          </h2>
          <p className="text-xl text-black/70 max-w-2xl mx-auto">
            From syllabus to structured learning in four simple steps.
          </p>
        </div>

        {/* Steps */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Step 1 */}
          <div className="relative">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-mint rounded-full flex items-center justify-center text-2xl font-bold border-4 border-white shadow-lg">
                1
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Create Course</h3>
              <p className="text-black/70 text-sm">
                Upload your syllabus, lecture slides, and course materials.
              </p>
            </div>
            <div className="mt-4 h-20 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center">
              <div className="text-xs text-gray-400">[Illustration: Upload]</div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="relative">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-sky rounded-full flex items-center justify-center text-2xl font-bold border-4 border-white shadow-lg">
                2
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Review Structure</h3>
              <p className="text-black/70 text-sm">
                AI extracts units and topics from your materials.
              </p>
            </div>
            <div className="mt-4 h-20 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center">
              <div className="text-xs text-gray-400">[Illustration: Structure]</div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="relative">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-lavender rounded-full flex items-center justify-center text-2xl font-bold border-4 border-white shadow-lg">
                3
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Generate Notes</h3>
              <p className="text-black/70 text-sm">
                Get structured explanations and visual diagrams.
              </p>
            </div>
            <div className="mt-4 h-20 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center">
              <div className="text-xs text-gray-400">[Illustration: Notes]</div>
            </div>
          </div>

          {/* Step 4 */}
          <div className="relative">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-peach rounded-full flex items-center justify-center text-2xl font-bold border-4 border-white shadow-lg">
                4
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Study & Learn</h3>
              <p className="text-black/70 text-sm">
                Explore topics, review diagrams, and master the material.
              </p>
            </div>
            <div className="mt-4 h-20 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center">
              <div className="text-xs text-gray-400">[Illustration: Learning]</div>
            </div>
          </div>
        </div>

        {/* Connection Line (Desktop Only) */}
        <div className="hidden lg:block absolute left-0 right-0 top-8 h-0.5 bg-gradient-to-r from-mint via-sky via-lavender to-peach opacity-20" style={{ width: "70%", margin: "0 auto" }} />
      </div>
    </section>
  );
}
