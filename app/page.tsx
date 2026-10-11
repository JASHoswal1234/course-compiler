import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-black rounded-md flex items-center justify-center">
              <span className="text-white font-bold text-lg">C</span>
            </div>
            <h1 className="text-xl font-semibold">Course Compiler</h1>
          </div>
          <nav className="flex items-center space-x-6">
            <Link 
              href="/auth/signin" 
              className="text-sm text-gray-600 hover:text-black transition-colors"
            >
              Sign in
            </Link>
            <Link 
              href="/auth/signup"
              className="text-sm bg-black text-white px-4 py-2 rounded-md hover:bg-gray-800 transition-colors"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="max-w-4xl text-center space-y-8">
          <div className="space-y-4">
            <h2 className="text-5xl sm:text-6xl font-bold tracking-tight">
              Transform Your Syllabus Into a{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-pink-500">
                Complete Learning System
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Upload your course materials and let AI generate structured content,
              interactive diagrams, and practice problems—all grounded in your
              actual syllabus.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/auth/signup"
              className="w-full sm:w-auto bg-black text-white px-8 py-3 rounded-md font-medium hover:bg-gray-800 transition-colors"
            >
              Start Compiling
            </Link>
            <Link
              href="#how-it-works"
              className="w-full sm:w-auto border-2 border-black text-black px-8 py-3 rounded-md font-medium hover:bg-gray-50 transition-colors"
            >
              See How It Works
            </Link>
          </div>

          {/* Simple Illustration Placeholder */}
          <div className="mt-16 relative">
            <div className="bg-accent-cream rounded-lg p-12 border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-black/10 rounded w-3/4"></div>
                    <div className="h-3 bg-black/5 rounded w-1/2"></div>
                  </div>
                  <div className="w-24 h-24 border-2 border-black rounded-lg bg-white"></div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-16 bg-white border-2 border-black rounded-lg"></div>
                  <div className="h-16 bg-white border-2 border-black rounded-lg"></div>
                  <div className="h-16 bg-white border-2 border-black rounded-lg"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="bg-gray-50 px-6 py-20">
        <div className="max-w-6xl mx-auto">
          <h3 className="text-3xl font-bold text-center mb-12">How It Works</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <div className="w-12 h-12 bg-blue-100 border-2 border-black rounded-lg flex items-center justify-center mb-4">
                <span className="text-2xl font-bold">1</span>
              </div>
              <h4 className="text-xl font-semibold mb-2">Upload Materials</h4>
              <p className="text-gray-600">
                Upload your syllabus, lecture slides, and course documents. We support PDF, PPT, and more.
              </p>
            </div>
            <div className="bg-white p-8 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <div className="w-12 h-12 bg-pink-100 border-2 border-black rounded-lg flex items-center justify-center mb-4">
                <span className="text-2xl font-bold">2</span>
              </div>
              <h4 className="text-xl font-semibold mb-2">AI Compiles Structure</h4>
              <p className="text-gray-600">
                Our AI extracts units, topics, and prerequisites, then generates high-quality content with source references.
              </p>
            </div>
            <div className="bg-white p-8 rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <div className="w-12 h-12 bg-green-100 border-2 border-black rounded-lg flex items-center justify-center mb-4">
                <span className="text-2xl font-bold">3</span>
              </div>
              <h4 className="text-xl font-semibold mb-2">Study & Master</h4>
              <p className="text-gray-600">
                Explore interactive diagrams, solve practice problems, and track your progress through the course.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white px-6 py-8">
        <div className="max-w-7xl mx-auto text-center text-sm text-gray-500">
          <p>© 2026 Course Compiler. Built for students who want to learn better.</p>
        </div>
      </footer>
    </main>
  );
}
