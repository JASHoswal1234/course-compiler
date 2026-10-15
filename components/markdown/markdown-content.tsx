'use client';

import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import type { Components } from 'react-markdown';
import 'katex/dist/katex.min.css';

interface MarkdownContentProps {
  content: string;
  className?: string;
}

/**
 * Renders markdown content with custom styling for academic content
 * Supports mathematical notation via LaTeX syntax:
 * - Inline math: $x = y$
 * - Block math: $$\int_0^1 x^2 dx$$
 */
export function MarkdownContent({ content, className = '' }: MarkdownContentProps) {
  const components: Components = {
    // Headings
    h1: ({ children }) => (
      <h1 className="text-2xl font-display font-bold mt-8 mb-4 text-black">{children}</h1>
    ),
    h2: ({ children }) => (
      <h2 className="text-xl font-display font-bold mt-6 mb-3 text-black">{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-lg font-semibold mt-5 mb-2 text-black">{children}</h3>
    ),
    h4: ({ children }) => (
      <h4 className="text-base font-semibold mt-4 mb-2 text-black/90">{children}</h4>
    ),
    
    // Paragraphs
    p: ({ children }) => <p className="mb-4 leading-relaxed text-black/80">{children}</p>,
    
    // Lists
    ul: ({ children }) => <ul className="list-disc list-outside ml-6 mb-4 space-y-2">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal list-outside ml-6 mb-4 space-y-2">{children}</ol>,
    li: ({ children }) => <li className="text-black/80 leading-relaxed">{children}</li>,
    
    // Emphasis
    strong: ({ children }) => <strong className="font-bold text-black">{children}</strong>,
    em: ({ children }) => <em className="italic text-black/90">{children}</em>,
    
    // Code
    code: ({ inline, children, ...props }: any) => {
      if (inline) {
        return (
          <code className="px-2 py-0.5 bg-sky/10 text-black border border-sky/20 rounded font-mono text-sm">
            {children}
          </code>
        );
      }
      return (
        <code className="block bg-black text-gray-100 p-5 rounded-xl overflow-x-auto text-sm font-mono my-4 shadow-inner" {...props}>
          {children}
        </code>
      );
    },
    
    // Pre (code blocks)
    pre: ({ children }) => <pre className="my-4">{children}</pre>,
    
    // Blockquote
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-lavender/50 bg-lavender/5 pl-6 py-4 italic text-black/80 my-5 rounded-r-xl">
        {children}
      </blockquote>
    ),
    
    // Links
    a: ({ href, children }) => (
      <a
        href={href}
        className="text-sky hover:text-sky/80 underline decoration-sky/30 hover:decoration-sky/60 transition-colors font-medium"
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    ),
    
    // Horizontal rule
    hr: () => <hr className="my-8 border-black/10" />,
    
    // Tables
    table: ({ children }) => (
      <div className="overflow-x-auto my-6">
        <table className="min-w-full border-collapse border-2 border-black/10 rounded-xl overflow-hidden">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => <thead className="bg-black/5">{children}</thead>,
    tbody: ({ children }) => <tbody>{children}</tbody>,
    tr: ({ children }) => <tr className="border-b border-black/10 last:border-0">{children}</tr>,
    th: ({ children }) => (
      <th className="px-4 py-3 text-left font-bold text-black border-r border-black/10 last:border-r-0">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="px-4 py-3 text-black/80 border-r border-black/10 last:border-r-0">{children}</td>
    ),
  };

  return (
    <div className={`prose prose-lg max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
