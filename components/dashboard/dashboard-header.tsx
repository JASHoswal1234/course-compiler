"use client";

import Link from "next/link";
import { useState } from "react";

interface DashboardHeaderProps {
  userEmail: string;
}

export function DashboardHeader({ userEmail }: DashboardHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="bg-white border-b border-black/10 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">S</span>
            </div>
            <span className="text-2xl font-semibold hidden sm:inline">Syllo</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link 
              href="/dashboard" 
              className="text-black font-medium hover:text-black/60 transition-colors"
            >
              Courses
            </Link>
            
            {/* Account Menu */}
            <div className="relative">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center space-x-2 text-sm text-black/70 hover:text-black transition-colors"
              >
                <div className="w-8 h-8 bg-lavender rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium">
                    {userEmail.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="max-w-[150px] truncate hidden lg:inline">{userEmail}</span>
                <svg
                  className={`w-4 h-4 transition-transform ${isMenuOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {isMenuOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-10" 
                    onClick={() => setIsMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border-2 border-black/10 py-2 z-20">
                    <div className="px-4 py-3 border-b border-black/10">
                      <p className="text-sm font-medium text-black truncate">{userEmail}</p>
                      <p className="text-xs text-black/50 mt-1">Signed in</p>
                    </div>
                    <form action="/auth/signout" method="POST">
                      <button
                        type="submit"
                        className="w-full text-left px-4 py-2 text-sm text-black hover:bg-gray-50 transition-colors"
                      >
                        Sign out
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden mt-4 pt-4 border-t border-black/10">
            <nav className="space-y-2">
              <Link 
                href="/dashboard" 
                className="block px-4 py-2 rounded-lg text-black hover:bg-gray-50 transition-colors"
              >
                Courses
              </Link>
              <div className="px-4 py-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-black truncate">{userEmail}</p>
              </div>
              <form action="/auth/signout" method="POST">
                <button
                  type="submit"
                  className="w-full text-left px-4 py-2 text-black hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Sign out
                </button>
              </form>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
