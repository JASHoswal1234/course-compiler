'use client';

import { useState } from 'react';
import type { ConceptContent } from '@/lib/schemas/content';
import { MarkdownContent } from '@/components/markdown/markdown-content';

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
  const [error, setError] = useState<string | null>(null);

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

  if (!content) {
    return (
      <div className="bg-white rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-12">
        <div className="text-center">
          <svg
            className="w-16 h-16 mx-auto mb-4 text-gray-300"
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
          <h3 className="text-lg font-semibold mb-2">No Content Generated</h3>
          <p className="text-gray-600 mb-6">Generate structured learning content for this topic</p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-6 py-3 bg-black text-white rounded-md font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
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
                Generating Content...
              </span>
            ) : (
              'Generate Content'
            )}
          </button>
          {error && (
            <div className="mt-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Regenerate Button */}
      <div className="flex justify-end">
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="px-4 py-2 bg-white border-2 border-gray-300 rounded-md text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          {generating ? 'Regenerating...' : 'Regenerate All'}
        </button>
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border-2 border-red-200 rounded-md p-3">
          {error}
        </div>
      )}

      {/* Definition */}
      {content.data.definition && (
        <ContentSection
          title="Definition"
          content={<MarkdownContent content={content.data.definition} />}
          sectionKey="definition"
          onRegenerate={handleRegenerateSection}
          regenerating={regeneratingSection === 'definition'}
        />
      )}

      {/* Simple Explanation */}
      {content.data.simpleExplanation && (
        <ContentSection
          title="Simple Explanation"
          content={<MarkdownContent content={content.data.simpleExplanation} />}
          sectionKey="simpleExplanation"
          onRegenerate={handleRegenerateSection}
          regenerating={regeneratingSection === 'simpleExplanation'}
        />
      )}

      {/* Technical Explanation */}
      {content.data.technicalExplanation && (
        <ContentSection
          title="Technical Explanation"
          content={<MarkdownContent content={content.data.technicalExplanation} />}
          sectionKey="technicalExplanation"
          onRegenerate={handleRegenerateSection}
          regenerating={regeneratingSection === 'technicalExplanation'}
        />
      )}

      {/* Prerequisites */}
      {content.data.prerequisites && content.data.prerequisites.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Prerequisites</h3>
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {content.data.prerequisites.map((prereq, index) => (
              <li key={index}>{prereq}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Key Points */}
      {content.data.keyPoints && content.data.keyPoints.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Key Points</h3>
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {content.data.keyPoints.map((point, index) => (
              <li key={index}>{point}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Examples */}
      {content.data.examples && content.data.examples.length > 0 && (
        <ContentSection
          title="Examples"
          content={
            <div className="space-y-4">
              {content.data.examples.map((example, index) => {
                // Handle both legacy string examples and new structured examples
                if (typeof example === 'string') {
                  return (
                    <div key={index}>
                      <MarkdownContent content={example} />
                    </div>
                  );
                }
                // Structured example with title and description
                return (
                  <div key={index} className="border-l-4 border-gray-300 pl-4">
                    <h4 className="font-semibold text-gray-900 mb-1">{example.title}</h4>
                    <MarkdownContent content={example.description} />
                    {example.explanation && (
                      <div className="text-gray-600 text-sm mt-2 italic">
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
      )}

      {/* Applications */}
      {content.data.applications && content.data.applications.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Real-World Applications</h3>
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {content.data.applications.map((app, index) => (
              <li key={index}>{app}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Advantages */}
      {content.data.advantages && content.data.advantages.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Advantages</h3>
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {content.data.advantages.map((adv, index) => (
              <li key={index}>{adv}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Disadvantages */}
      {content.data.disadvantages && content.data.disadvantages.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Disadvantages</h3>
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {content.data.disadvantages.map((dis, index) => (
              <li key={index}>{dis}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Common Mistakes */}
      {content.data.commonMistakes && content.data.commonMistakes.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Common Mistakes</h3>
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {content.data.commonMistakes.map((mistake, index) => (
              <li key={index}>{mistake}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Algorithm */}
      {content.data.algorithm && (
        <ContentSection
          title="Algorithm"
          content={<pre className="text-sm text-gray-700 whitespace-pre-wrap">{content.data.algorithm}</pre>}
          sectionKey="algorithm"
          onRegenerate={handleRegenerateSection}
          regenerating={regeneratingSection === 'algorithm'}
        />
      )}

      {/* Code Examples */}
      {content.data.codeExamples && content.data.codeExamples.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Code Examples</h3>
          <div className="space-y-4">
            {content.data.codeExamples.map((example, index) => (
              <div key={index}>
                <div className="text-sm text-gray-600 mb-2">{example.language}</div>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-md overflow-x-auto text-sm">
                  <code>{example.code}</code>
                </pre>
                {example.explanation && (
                  <p className="text-sm text-gray-700 mt-2">{example.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exam Answer */}
      {content.data.examAnswer && (
        <ContentSection
          title="Exam-Ready Answer"
          content={<MarkdownContent content={content.data.examAnswer} />}
          sectionKey="examAnswer"
          onRegenerate={handleRegenerateSection}
          regenerating={regeneratingSection === 'examAnswer'}
          highlighted
        />
      )}

      {/* Related Topics */}
      {content.data.relatedTopics && content.data.relatedTopics.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Related Topics</h3>
          <div className="flex flex-wrap gap-2">
            {content.data.relatedTopics.map((topic, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
              >
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* References */}
      {content.data.references && content.data.references.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6">
          <h3 className="text-lg font-semibold mb-3">Source References</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            {content.data.references.map((ref, index) => (
              <li key={index}>
                {ref.filename}
                {ref.page && ` (page ${ref.page})`}
                {ref.section && ` - ${ref.section}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Metadata */}
      <div className="text-xs text-gray-500 text-center">
        Generated {new Date(content.createdAt).toLocaleString()}
        {content.updatedAt !== content.createdAt && (
          <> • Updated {new Date(content.updatedAt).toLocaleString()}</>
        )}
      </div>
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
      className={`bg-white rounded-lg border-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-6 ${
        highlighted ? 'border-yellow-400 bg-yellow-50' : 'border-black'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <button
          onClick={() => onRegenerate(sectionKey)}
          disabled={regenerating}
          className="text-sm text-gray-600 hover:text-gray-900 disabled:opacity-50"
          title="Regenerate this section"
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
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
      <div className="text-gray-700">{content}</div>
    </div>
  );
}
