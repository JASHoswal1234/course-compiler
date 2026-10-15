import Link from "next/link";
import { FloatingCard } from "./floating-card";

export function HeroSection() {
  return (
    <section className="relative pt-32 pb-24 px-6 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        {/* Illustration Placeholders - Static positioned, hidden on mobile */}
        <div className="hidden lg:block pointer-events-none">
          {/* Top Left - Reading figure with lightbulb */}
          <div className="absolute top-20 left-12 w-36 h-36 bg-white border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
            <div className="text-center text-xs text-gray-400 p-2">
              [illustration-reading-idea.png]
              <br/>
              <span className="text-[10px]">Figure reading with lightbulb</span>
            </div>
          </div>

          {/* Top Right - Stack of books figure */}
          <div className="absolute top-16 right-8 w-40 h-40 bg-coral/10 border-2 border-dashed border-coral/30 rounded-2xl flex items-center justify-center">
            <div className="text-center text-xs text-gray-400 p-2">
              [illustration-books-stack.png]
              <br/>
              <span className="text-[10px]">Figure with stack of books</span>
            </div>
          </div>

          {/* Middle Left - Study figure with laptop */}
          <div className="absolute top-72 left-8 w-36 h-36 bg-white border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
            <div className="text-center text-xs text-gray-400 p-2">
              [illustration-studying.png]
              <br/>
              <span className="text-[10px]">Figure studying with laptop</span>
            </div>
          </div>

          {/* Bottom Right - Thinking figure with thought bubble */}
          <div className="absolute top-96 right-12 w-36 h-36 bg-white border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
            <div className="text-center text-xs text-gray-400 p-2">
              [illustration-thinking.png]
              <br/>
              <span className="text-[10px]">Figure with thought bubble</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-center max-w-4xl mx-auto">
          {/* Main Headline */}
          <h1 className="text-6xl sm:text-7xl lg:text-8xl font-display font-bold leading-tight mb-6 animate-fade-in-up">
            your syllabus,
            <br />
            <span className="inline-block">understood.</span>
          </h1>

          {/* Supporting Message */}
          <p className="text-xl sm:text-2xl text-black/70 max-w-2xl mx-auto mb-12 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
            Turn your course materials into structured notes, visual explanations,
            and study resources tailored to what you need to learn.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
            <Link
              href="/auth/signup"
              className="w-full sm:w-auto bg-black text-white px-8 py-4 rounded-full text-lg font-medium hover:bg-black/80 transition-all hover:scale-105"
            >
              Start Learning
            </Link>
            <Link
              href="#how-it-works"
              className="w-full sm:w-auto border-2 border-black text-black px-8 py-4 rounded-full text-lg font-medium hover:bg-black/5 transition-all"
            >
              See How It Works
            </Link>
          </div>
        </div>

        {/* Floating Pastel Cards - Inspired by Kinetic design */}
        <div className="relative mt-20 h-[400px] hidden lg:block">
          {/* Biology Card - Top Left */}
          <FloatingCard
            color="mint"
            className="absolute top-0 left-[5%] w-64 rotate-[-4deg]"
            delay={0}
          >
            <div className="text-xs font-medium text-black/50 mb-1">BIOLOGY</div>
            <div className="font-semibold text-lg mb-2">Cell Structure</div>
            <div className="text-sm text-black/70">
              Organelles, membranes, and biological processes
            </div>
            <div className="mt-3 h-16 bg-white/50 rounded border border-black/10 flex items-center justify-center text-xs text-black/40">
              [Diagram Placeholder]
            </div>
          </FloatingCard>

          {/* Economics Card - Top Right */}
          <FloatingCard
            color="peach"
            className="absolute top-8 right-[8%] w-72 rotate-[3deg]"
            delay={0.3}
          >
            <div className="text-xs font-medium text-black/50 mb-1">ECONOMICS</div>
            <div className="font-semibold text-lg mb-2">Supply & Demand</div>
            <div className="text-sm text-black/70">
              Market equilibrium and price mechanisms
            </div>
            <div className="mt-3 h-16 bg-white/50 rounded border border-black/10 flex items-center justify-center text-xs text-black/40">
              [Concept Map Placeholder]
            </div>
          </FloatingCard>

          {/* Computer Science Card - Middle Left */}
          <FloatingCard
            color="sky"
            className="absolute top-32 left-[15%] w-60 rotate-[2deg]"
            delay={0.6}
          >
            <div className="text-xs font-medium text-black/50 mb-1">COMPUTER SCIENCE</div>
            <div className="font-semibold text-lg mb-2">Algorithms</div>
            <div className="text-sm text-black/70">
              Flowcharts and system architecture
            </div>
          </FloatingCard>

          {/* History Card - Bottom Right */}
          <FloatingCard
            color="butter"
            className="absolute bottom-8 right-[15%] w-64 rotate-[-3deg]"
            delay={0.9}
          >
            <div className="text-xs font-medium text-black/50 mb-1">HISTORY</div>
            <div className="font-semibold text-lg mb-2">Timelines</div>
            <div className="text-sm text-black/70">
              Cause-and-effect relationships over time
            </div>
          </FloatingCard>

          {/* Small accent card - Center */}
          <FloatingCard
            color="lavender"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 rotate-[6deg]"
            delay={1.2}
          >
            <div className="text-center">
              <div className="text-2xl font-bold mb-1">Any Subject</div>
              <div className="text-sm text-black/60">
                Works across all academic domains
              </div>
            </div>
          </FloatingCard>
        </div>

        {/* Mobile-friendly stacked cards */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 gap-4 lg:hidden">
          <FloatingCard color="mint" delay={0}>
            <div className="text-xs font-medium text-black/50 mb-1">BIOLOGY</div>
            <div className="font-semibold">Cell Structure</div>
          </FloatingCard>
          <FloatingCard color="sky" delay={0.1}>
            <div className="text-xs font-medium text-black/50 mb-1">CS</div>
            <div className="font-semibold">Algorithms</div>
          </FloatingCard>
          <FloatingCard color="peach" delay={0.2}>
            <div className="text-xs font-medium text-black/50 mb-1">ECONOMICS</div>
            <div className="font-semibold">Supply & Demand</div>
          </FloatingCard>
          <FloatingCard color="butter" delay={0.3}>
            <div className="text-xs font-medium text-black/50 mb-1">HISTORY</div>
            <div className="font-semibold">Timelines</div>
          </FloatingCard>
        </div>
      </div>
    </section>
  );
}
