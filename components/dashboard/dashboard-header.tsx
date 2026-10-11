import Link from "next/link";

interface DashboardHeaderProps {
  userEmail: string;
}

export function DashboardHeader({ userEmail }: DashboardHeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-black rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-lg">C</span>
          </div>
          <h1 className="text-xl font-semibold">Course Compiler</h1>
        </Link>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">{userEmail}</span>
          <form action="/auth/signout" method="POST">
            <button
              type="submit"
              className="text-sm text-gray-600 hover:text-black transition-colors"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
