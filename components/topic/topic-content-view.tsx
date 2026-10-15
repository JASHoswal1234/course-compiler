'use client';

import { useState, useEffect } from 'react';
import type { ConceptContent } from '@/lib/schemas/content';
import { MarkdownContent } from '@/components/markdown/markdown-content';
import { DiagramViewer } from '@/components/diagram/diagram-viewer';

interface ContentData {
  id: string;
  topicId: string;
  data: ConceptContent;
  promptVersion: string | null;
  modelVersion: string | null;
  createdAt: string;
  updatedAt: string;
}

interface TopicContentViewProps {
  topicId: string;
  topicTitle: string;
  initialContent: ContentData | null;
}

export function TopicContentView({
  topicId,
  topicTitle,
  initialContent,
}: TopicContentViewProps) {
  const [content, setContent] = useState<ContentData | null>(initialContent);
  const [generating, setGenerating] = useState(false);
  const [regeneratingSection, setRegeneratingSection] = useState<string | null>(null);
  const [generatingDiagrams, setGeneratingDiagrams] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTableOfContents, setShowTableOfContents] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Show back to top button when scrolling down
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 500);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);

    try {
      const response = await fetch(`/api/topics/${topicId}/content/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          includeExamples: true,
          includeCode: false,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to generate content');
      }

      // Fetch the generated content
      const contentResponse = await fetch(`/api/topics/${topicId}/content`);
      const contentData = await contentResponse.json();

      if (contentResponse.ok && contentData.content) {
        setContent(contentData.content);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate content');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerateSection = async (section: string) => {
    if (!content) return;

    setRegeneratingSection(section);
    setError(null);

    try {
      const response = await fetch(`/api/content/${content.id}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to regenerate section');
      }

      // Fetch updated content
      const contentResponse = await fetch(`/api/topics/${topicId}/content`);
      const contentData = await contentResponse.json();

      if (contentResponse.ok && contentData.content) {
        setContent(contentData.content);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate section');
    } finally {
      setRegeneratingSection(null);
    }
  };

  const handleGenerateDiagrams = async (regenerate: boolean = false) => {
    if (!content) return;

    setGeneratingDiagrams(true);
    setError(null);

    try {
      const response = await fetch(`/api/topics/${topicId}/diagrams/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regenerate, maxDiagrams: 2 }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific error cases
        if (data.error?.code === 'DIAGRAMS_EXIST') {
          // Ask user if they want to regenerate
          if (confirm('Diagrams already exist. Do you want to replace them?')) {
            return handleGenerateDiagrams(true);
          }
          return;
        }
        throw new Error(data.error?.message || 'Failed to generate diagrams');
      }

      // Fetch updated content
      const contentResponse = await fetch(`/api/topics/${topicId}/content`);
      const contentData = await contentResponse.json();

      if (contentResponse.ok && contentData.content) {
        setContent(contentData.content);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate diagrams');
    } finally {
      setGeneratingDiagrams(false);
    }
  };

  if (!content) {
    return (
      <div className="bg-gradient-to-br from-butter/10 via-peach/10 to-lavender/10 rounded-2xl border-2 border-black/10 p-12">
        <div className="text-center max-w-md mx-auto">
          <div className="w-20 h-20 bg-butter/20 rounded-full flex items-center justify-center mx-auto mb-6 border-2 border-butter/30">
            <svg
              className="w-10 h-10 text-butter"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <h3 className="font-display font-bold text-2xl mb-3">generate notes.</h3>
          <p className="text-black/60 mb-8">
            Create structured learning content for this topic to start studying.
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-8 py-4 bg-black text-white rounded-full font-semibold hover:bg-black/80 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 shadow-lg"
          >
            {generating ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Generating Notes...
              </span>
            ) : (
              'Generate Notes'
            )}
          </button>
          {error && (
            <div className="mt-6 bg-coral/20 border-2 border-coral rounded-xl p-4" role="alert">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-black font-medium flex-1">{error}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Action Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Table of Contents Toggle */}
        <button
          onClick={() => setShowTableOfContents(!showTableOfContents)}
          className="px-4 py-2 bg-white border-2 border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          {showTableOfContents ? 'Hide' : 'Show'} Contents
        </button>

        {/* Regenerate All Button */}
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="px-5 py-2.5 bg-white border-2 border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 disabled:opacity-50 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {generating ? 'Regenerating...' : 'Regenerate All'}
        </button>
      </div>

      {error && (
        <div className="bg-coral/20 border-2 border-coral rounded-xl p-4" role="alert">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <p className="text-sm text-black font-medium">{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-xs text-black/60 hover:text-black mt-1 underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table of Contents */}
      {showTableOfContents && (
        <div className="bg-gradient-to-br from-sky/5 via-lavender/5 to-peach/5 rounded-2xl border-2 border-black/10 p-6">
          <h3 className="text-lg font-display font-bold mb-4 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            table of contents.
          </h3>
          <nav className="space-y-2">
            {content.data.definition && (
              <a href="#definition" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Definition
              </a>
            )}
            {content.data.simpleExplanation && (
              <a href="#simple-explanation" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Simple Explanation
              </a>
            )}
            {content.data.technicalExplanation && (
              <a href="#technical-explanation" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Technical Explanation
              </a>
            )}
            {content.data.diagrams && content.data.diagrams.length > 0 && (
              <a href="#diagrams" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Diagrams ({content.data.diagrams.length})
              </a>
            )}
            {content.data.prerequisites && content.data.prerequisites.length > 0 && (
              <a href="#prerequisites" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Prerequisites
              </a>
            )}
            {content.data.keyPoints && content.data.keyPoints.length > 0 && (
              <a href="#key-points" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Key Points
              </a>
            )}
            {content.data.examples && content.data.examples.length > 0 && (
              <a href="#examples" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Examples ({content.data.examples.length})
              </a>
            )}
            {content.data.applications && content.data.applications.length > 0 && (
              <a href="#applications" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Real-World Applications
              </a>
            )}
            {content.data.advantages && content.data.advantages.length > 0 && (
              <a href="#advantages" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Advantages
              </a>
            )}
            {content.data.disadvantages && content.data.disadvantages.length > 0 && (
              <a href="#disadvantages" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Disadvantages
              </a>
            )}
            {content.data.commonMistakes && content.data.commonMistakes.length > 0 && (
              <a href="#common-mistakes" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Common Mistakes
              </a>
            )}
            {content.data.algorithm && (
              <a href="#algorithm" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Algorithm
              </a>
            )}
            {content.data.codeExamples && content.data.codeExamples.length > 0 && (
              <a href="#code-examples" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Code Examples
              </a>
            )}
            {content.data.examAnswer && (
              <a href="#exam-answer" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Exam-Ready Answer
              </a>
            )}
            {content.data.relatedTopics && content.data.relatedTopics.length > 0 && (
              <a href="#related-topics" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Related Topics
              </a>
            )}
            {content.data.references && content.data.references.length > 0 && (
              <a href="#references" className="block text-sm text-black/70 hover:text-black hover:pl-2 transition-all">
                → Source References
              </a>
            )}
          </nav>
        </div>
      )}

      {/* Definition */}
      {content.data.definition && (
        <div id="definition">
          <ContentSection
            title="definition."
            content={<MarkdownContent content={content.data.definition} />}
            sectionKey="definition"
            onRegenerate={handleRegenerateSection}
            regenerating={regeneratingSection === 'definition'}
          />
        </div>
      )}

      {/* Simple Explanation */}
      {content.data.simpleExplanation && (
        <div id="simple-explanation">
          <ContentSection
            title="simple explanation."
            content={<MarkdownContent content={content.data.simpleExplanation} />}
            sectionKey="simpleExplanation"
            onRegenerate={handleRegenerateSection}
            regenerating={regeneratingSection === 'simpleExplanation'}
          />
        </div>
      )}

      {/* Technical Explanation */}
      {content.data.technicalExplanation && (
        <div id="technical-explanation">
          <ContentSection
            title="technical explanation."
            content={<MarkdownContent content={content.data.technicalExplanation} />}
            sectionKey="technicalExplanation"
            onRegenerate={handleRegenerateSection}
            regenerating={regeneratingSection === 'technicalExplanation'}
          />
        </div>
      )}

      {/* Diagrams */}
      {content.data.diagrams && content.data.diagrams.length > 0 ? (
        <div id="diagrams" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold">diagrams.</h2>
            <button
              onClick={() => handleGenerateDiagrams(true)}
              disabled={generatingDiagrams}
              className="text-sm text-black/60 hover:text-black disabled:opacity-50 flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-black/5 transition-colors"
              title="Regenerate diagrams"
            >
              {generatingDiagrams ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Regenerating...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Regenerate
                </>
              )}
            </button>
          </div>
          {content.data.diagrams.map((diagram, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8"
            >
              <h3 className="text-xl font-bold mb-6">{diagram.title}</h3>
              <DiagramViewer diagram={diagram} />
            </div>
          ))}
        </div>
      ) : content.data.technicalExplanation ? (
        <div id="diagrams" className="bg-gradient-to-br from-butter/10 via-peach/10 to-lavender/10 rounded-2xl border-2 border-black/10 p-10">
          <div className="text-center max-w-md mx-auto">
            <div className="w-16 h-16 bg-lavender/20 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-lavender/30">
              <svg
                className="w-8 h-8 text-lavender"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"
                />
              </svg>
            </div>
            <h3 className="font-display font-bold text-xl mb-3">add diagrams.</h3>
            <p className="text-black/60 mb-6">
              Generate visual diagrams to help explain this topic
            </p>
            <button
              onClick={() => handleGenerateDiagrams(false)}
              disabled={generatingDiagrams}
              className="px-6 py-3 bg-black text-white rounded-full font-medium hover:bg-black/80 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105"
            >
              {generatingDiagrams ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Generating...
                </span>
              ) : (
                'Generate Diagrams'
              )}
            </button>
          </div>
        </div>
      ) : null}

      {/* Prerequisites */}
      {content.data.prerequisites && content.data.prerequisites.length > 0 && (
        <div id="prerequisites" className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4">prerequisites.</h3>
          <ul className="space-y-2">
            {content.data.prerequisites.map((prereq, index) => (
              <li key={index} className="flex items-start gap-3">
                <svg className="w-5 h-5 text-sky flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-black/80">{prereq}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Key Points */}
      {content.data.keyPoints && content.data.keyPoints.length > 0 && (
        <div id="key-points" className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4">key points.</h3>
          <ul className="space-y-3">
            {content.data.keyPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-peach/20 rounded-full flex items-center justify-center text-xs font-bold text-black border-2 border-peach/30">
                  {index + 1}
                </span>
                <span className="text-black/80 flex-1">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Examples */}
      {content.data.examples && content.data.examples.length > 0 && (
        <div id="examples">
          <ContentSection
            title="examples."
            content={
              <div className="space-y-6">
                {content.data.examples.map((example, index) => {
                  // Handle both legacy string examples and new structured examples
                  if (typeof example === 'string') {
                    return (
                      <div key={index} className="pb-4 border-b border-black/10 last:border-0 last:pb-0">
                        <MarkdownContent content={example} />
                      </div>
                    );
                  }
                  // Structured example with title and description
                  return (
                    <div key={index} className="border-l-4 border-sky/30 pl-6 py-2">
                      <h4 className="font-bold text-black mb-2">{example.title}</h4>
                      <MarkdownContent content={example.description} />
                      {example.explanation && (
                        <div className="text-black/70 text-sm mt-3 italic bg-sky/5 p-4 rounded-lg">
                          <MarkdownContent content={example.explanation} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            }
            sectionKey="examples"
            onRegenerate={handleRegenerateSection}
            regenerating={regeneratingSection === 'examples'}
          />
        </div>
      )}

      {/* Applications */}
      {content.data.applications && content.data.applications.length > 0 && (
        <div id="applications" className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4">real-world applications.</h3>
          <ul className="space-y-2">
            {content.data.applications.map((app, index) => (
              <li key={index} className="flex items-start gap-3">
                <svg className="w-5 h-5 text-mint flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-black/80">{app}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Advantages */}
      {content.data.advantages && content.data.advantages.length > 0 && (
        <div id="advantages" className="bg-white rounded-2xl border-2 border-mint/30 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4 text-mint">advantages.</h3>
          <ul className="space-y-2">
            {content.data.advantages.map((adv, index) => (
              <li key={index} className="flex items-start gap-3">
                <svg className="w-5 h-5 text-mint flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span className="text-black/80">{adv}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Disadvantages */}
      {content.data.disadvantages && content.data.disadvantages.length > 0 && (
        <div id="disadvantages" className="bg-white rounded-2xl border-2 border-coral/30 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4 text-coral">disadvantages.</h3>
          <ul className="space-y-2">
            {content.data.disadvantages.map((dis, index) => (
              <li key={index} className="flex items-start gap-3">
                <svg className="w-5 h-5 text-coral flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span className="text-black/80">{dis}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Common Mistakes */}
      {content.data.commonMistakes && content.data.commonMistakes.length > 0 && (
        <div id="common-mistakes" className="bg-butter/10 rounded-2xl border-2 border-butter/30 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4">common mistakes.</h3>
          <ul className="space-y-3">
            {content.data.commonMistakes.map((mistake, index) => (
              <li key={index} className="flex items-start gap-3 p-3 bg-white rounded-xl border border-butter/20">
                <svg className="w-5 h-5 text-butter flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="text-black/80 flex-1">{mistake}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Algorithm */}
      {content.data.algorithm && (
        <div id="algorithm">
          <ContentSection
            title="algorithm."
            content={<pre className="text-sm text-black/80 whitespace-pre-wrap font-mono bg-black/5 p-4 rounded-xl">{content.data.algorithm}</pre>}
            sectionKey="algorithm"
            onRegenerate={handleRegenerateSection}
            regenerating={regeneratingSection === 'algorithm'}
          />
        </div>
      )}

      {/* Code Examples */}
      {content.data.codeExamples && content.data.codeExamples.length > 0 && (
        <div id="code-examples" className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-6">code examples.</h3>
          <div className="space-y-6">
            {content.data.codeExamples.map((example, index) => (
              <div key={index}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-black/70 uppercase tracking-wide">{example.language}</span>
                </div>
                <pre className="bg-black text-gray-100 p-6 rounded-xl overflow-x-auto text-sm font-mono shadow-inner">
                  <code>{example.code}</code>
                </pre>
                {example.explanation && (
                  <p className="text-sm text-black/70 mt-3 px-2">{example.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exam Answer */}
      {content.data.examAnswer && (
        <div id="exam-answer">
          <ContentSection
            title="exam-ready answer."
            content={<MarkdownContent content={content.data.examAnswer} />}
            sectionKey="examAnswer"
            onRegenerate={handleRegenerateSection}
            regenerating={regeneratingSection === 'examAnswer'}
            highlighted
          />
        </div>
      )}

      {/* Related Topics */}
      {content.data.relatedTopics && content.data.relatedTopics.length > 0 && (
        <div id="related-topics" className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4">related topics.</h3>
          <div className="flex flex-wrap gap-2">
            {content.data.relatedTopics.map((topic, index) => (
              <span
                key={index}
                className="px-4 py-2 bg-lavender/20 border-2 border-lavender/30 text-black font-medium rounded-full text-sm hover:bg-lavender/30 transition-colors"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* References */}
      {content.data.references && content.data.references.length > 0 && (
        <div id="references" className="bg-white rounded-2xl border-2 border-black/10 shadow-lg p-8">
          <h3 className="text-xl font-display font-bold mb-4">source references.</h3>
          <ul className="space-y-3">
            {content.data.references.map((ref, index) => (
              <li key={index} className="flex items-start gap-3 p-3 bg-black/5 rounded-xl">
                <svg className="w-5 h-5 text-black/40 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="text-sm text-black/80 flex-1">
                  <span className="font-medium">{ref.filename}</span>
                  {ref.page && <span className="text-black/60"> • page {ref.page}</span>}
                  {ref.section && <span className="text-black/60"> • {ref.section}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Metadata */}
      <div className="text-xs text-black/40 text-center py-4 border-t border-black/5 mt-8">
        Generated {new Date(content.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
        {content.updatedAt !== content.createdAt && (
          <> • Updated {new Date(content.updatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</>
        )}
      </div>

      {/* Back to Top Button */}
      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 p-4 bg-black text-white rounded-full shadow-2xl hover:bg-black/80 transition-all hover:scale-110 z-50"
          aria-label="Back to top"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </button>
      )}
    </div>
  );
}

interface ContentSectionProps {
  title: string;
  content: React.ReactNode;
  sectionKey: string;
  onRegenerate: (section: string) => void;
  regenerating: boolean;
  highlighted?: boolean;
}

function ContentSection({
  title,
  content,
  sectionKey,
  onRegenerate,
  regenerating,
  highlighted = false,
}: ContentSectionProps) {
  return (
    <div
      className={`bg-white rounded-2xl border-2 shadow-lg p-8 ${
        highlighted ? 'border-peach/50 bg-peach/5' : 'border-black/10'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-2xl font-display font-bold">{title}</h3>
        <button
          onClick={() => onRegenerate(sectionKey)}
          disabled={regenerating}
          className="p-2 text-black/40 hover:text-black hover:bg-black/5 rounded-lg transition-colors disabled:opacity-50"
          title="Regenerate this section"
          aria-label={`Regenerate ${title}`}
        >
          {regenerating ? (
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          )}
        </button>
      </div>
      <div className="text-black/80 leading-relaxed">{content}</div>
    </div>
  );
}
