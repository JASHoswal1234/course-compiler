import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-black/10 bg-gray-50 px-6 py-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between space-y-6 md:space-y-0">
          {/* Logo and Tagline */}
          <div className="flex flex-col items-center md:items-start space-y-2">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-black rounded-md flex items-center justify-center">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <span className="text-xl font-semibold">Syllo</span>
            </div>
            <p className="text-sm text-black/60">
              Transform syllabi into structured learning systems
            </p>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-wrap items-center justify-center gap-6 text-sm">
            <Link href="#features" className="hover:text-black/60 transition-colors">
              Features
            </Link>
            <Link href="#how-it-works" className="hover:text-black/60 transition-colors">
              How It Works
            </Link>
            <Link href="#examples" className="hover:text-black/60 transition-colors">
              Examples
            </Link>
            <Link href="/auth/signin" className="hover:text-black/60 transition-colors">
              Sign In
            </Link>
            <Link href="/auth/signup" className="font-medium hover:text-black/60 transition-colors">
              Get Started
            </Link>
          </nav>
        </div>

        {/* Copyright */}
        <div className="mt-8 pt-8 border-t border-black/10 text-center text-sm text-black/50">
          <p>© {new Date().getFullYear()} Syllo. Built for students who want to learn better.</p>
        </div>
      </div>
    </footer>
  );
}
