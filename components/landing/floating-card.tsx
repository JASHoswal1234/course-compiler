import { ReactNode } from "react";

interface FloatingCardProps {
  children: ReactNode;
  color: "sky" | "mint" | "lavender" | "peach" | "butter" | "coral";
  className?: string;
  delay?: number;
}

const colorClasses = {
  sky: "bg-sky",
  mint: "bg-mint",
  lavender: "bg-lavender",
  peach: "bg-peach",
  butter: "bg-butter",
  coral: "bg-coral",
};

export function FloatingCard({ children, color, className = "", delay = 0 }: FloatingCardProps) {
  const delayClass = delay > 0 ? "animate-float-delayed" : "animate-float";
  
  return (
    <div
      className={`${colorClasses[color]} p-6 rounded-2xl shadow-lg ${delayClass} ${className}`}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  );
}
