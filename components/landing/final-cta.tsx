import Link from "next/link";

export function FinalCTA() {
  return (
    <section className="py-24 px-6 bg-white">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-5xl sm:text-6xl font-display font-bold mb-6">
          ready to start
          <br />
          learning better?
        </h2>
        <p className="text-xl text-black/70 mb-10 max-w-2xl mx-auto">
          Join students who are transforming their course materials into
          structured, visual learning systems.
        </p>
        <Link
          href="/auth/signup"
          className="inline-block bg-black text-white px-12 py-5 rounded-full text-lg font-medium hover:bg-black/80 transition-all hover:scale-105 shadow-lg"
        >
          Get Started Free
        </Link>
        <p className="mt-6 text-sm text-black/50">
          No credit card required • Start compiling in minutes
        </p>
      </div>
    </section>
  );
}
