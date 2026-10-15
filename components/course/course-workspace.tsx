'use client';

import Link from 'next/link';
import { useState } from 'react';
import { getDocumentLabels } from '@/lib/utils/document-labels';

interface Topic {
  id: string;
  title: string;
  description: string | null;
  orderIndex: number;
  hasContent: boolean;
}

interface Unit {
  id: string;
  title: string;
  description: string | null;
  orderIndex: number;
  topics: Topic[];
}

interface CourseWorkspaceProps {
  courseId: string;
  courseTitle: string;
  units: Unit[];
  documentType?: string | null;
}

export function CourseWorkspace({
  courseId,
  courseTitle,
  units,
  documentType,
}: CourseWorkspaceProps) {
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set(units.map(u => u.id)));

  const labels = getDocumentLabels(documentType);

  const toggleUnit = (unitId: string) => {
    setExpandedUnits(prev => {
      const next = new Set(prev);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      return next;
    });
  };

  const totalTopics = units.reduce((sum, u) => sum + u.topics.length, 0);
  const topicsWithContent = units.reduce(
    (sum, u) => sum + u.topics.filter(t => t.hasContent).length,
    0
  );

  if (units.length === 0) {
    return (
      <div className="text-center py-20 bg-butter/10 rounded-2xl border-2 border-dashed border-butter/30">
        <div className="w-24 h-24 bg-butter/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-12 h-12 text-butter"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
        </div>
        <h3 className="font-display font-bold text-2xl text-black mb-3">
          no course structure yet.
        </h3>
        <p className="text-black/60 mb-6 max-w-md mx-auto">
          Upload documents and parse your syllabus to create the course structure before you can start learning.
        </p>
        <Link
          href={`/dashboard/courses/${courseId}`}
          className="inline-flex items-center gap-2 px-6 py-3 bg-black text-white rounded-full font-medium hover:bg-black/80 transition-all hover:scale-105"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Set Up Course
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Course Overview */}
      <div className="bg-gradient-to-br from-sky/10 via-lavender/10 to-peach/10 rounded-2xl border-2 border-black/10 p-8">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex-1">
            <h2 className="font-display font-bold text-3xl mb-3">ready to learn.</h2>
            <p className="text-black/70 mb-4">
              Your course is structured into {units.length} {labels.unitLabel.toLowerCase()}
              {units.length !== 1 ? 's' : ''} with {totalTopics} {labels.topicLabel.toLowerCase()}
              {totalTopics !== 1 ? 's' : ''}.
            </p>
            {topicsWithContent === 0 ? (
              <p className="text-black/60 text-sm">
                Generate notes for topics to start learning.
              </p>
            ) : topicsWithContent < totalTopics ? (
              <div className="flex items-center gap-3">
                <div className="flex-1 max-w-xs">
                  <div className="h-3 bg-white/50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-mint to-sky transition-all"
                      style={{ width: `${(topicsWithContent / totalTopics) * 100}%` }}
                    />
                  </div>
                </div>
                <p className="text-sm font-medium text-black/70">
                  {topicsWithContent} / {totalTopics} notes generated
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-mint">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-semibold">All notes generated</p>
              </div>
            )}
          </div>
          <Link
            href={`/dashboard/courses/${courseId}`}
            className="px-5 py-2.5 bg-white border-2 border-black/10 rounded-xl font-medium text-sm hover:bg-black/5 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Manage Course
          </Link>
        </div>
      </div>

      {/* Units and Topics */}
      <div className="space-y-6">
        {units.map((unit) => {
          const isExpanded = expandedUnits.has(unit.id);
          const topicsWithContentInUnit = unit.topics.filter(t => t.hasContent).length;

          return (
            <div
              key={unit.id}
              className="bg-white rounded-2xl border-2 border-black/10 shadow-lg overflow-hidden hover:border-black/20 transition-colors"
            >
              {/* Unit Header */}
              <button
                onClick={() => toggleUnit(unit.id)}
                className="w-full px-8 py-6 flex items-center justify-between gap-4 hover:bg-black/5 transition-colors text-left"
              >
                <div className="flex items-start gap-4 flex-1">
                  <div className="flex-shrink-0 w-12 h-12 bg-sky/20 rounded-xl flex items-center justify-center border-2 border-sky/30">
                    <span className="text-lg font-bold text-black">
                      {unit.orderIndex + 1}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-black/50 uppercase tracking-wide">
                        {labels.unitLabel}
                      </span>
                      <span className="text-xs text-black/40">•</span>
                      <span className="text-xs text-black/50">
                        {unit.topics.length} {labels.topicLabel.toLowerCase()}
                        {unit.topics.length !== 1 ? 's' : ''}
                      </span>
                      {topicsWithContentInUnit > 0 && (
                        <>
                          <span className="text-xs text-black/40">•</span>
                          <span className="text-xs text-mint font-semibold">
                            {topicsWithContentInUnit} with notes
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-black mb-1">
                      {unit.title}
                    </h3>
                    {unit.description && (
                      <p className="text-sm text-black/60 line-clamp-2">
                        {unit.description}
                      </p>
                    )}
                  </div>
                </div>
                <svg
                  className={`w-6 h-6 text-black/40 flex-shrink-0 transition-transform ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* Topics List */}
              {isExpanded && (
                <div className="border-t-2 border-black/10 bg-black/5">
                  {unit.topics.length === 0 ? (
                    <div className="px-8 py-8 text-center text-black/50">
                      <p className="text-sm">
                        No {labels.topicLabel.toLowerCase()}s in this {labels.unitLabel.toLowerCase()}.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y-2 divide-black/10">
                      {unit.topics.map((topic, index) => (
                        <Link
                          key={topic.id}
                          href={`/dashboard/topics/${topic.id}`}
                          className="flex items-center gap-4 px-8 py-5 hover:bg-white/50 transition-colors group"
                        >
                          <div className="flex-shrink-0 w-8 h-8 bg-white rounded-lg flex items-center justify-center border-2 border-black/10 group-hover:border-black/20 transition-colors">
                            <span className="text-sm font-semibold text-black/70">
                              {index + 1}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-black group-hover:text-black/80 transition-colors mb-0.5">
                              {topic.title}
                            </h4>
                            {topic.description && (
                              <p className="text-sm text-black/60 line-clamp-1">
                                {topic.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {topic.hasContent ? (
                              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-mint/20 border-2 border-mint/30 rounded-full text-xs font-semibold text-black">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Notes Ready
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 px-3 py-1.5 bg-butter/20 border-2 border-butter/30 rounded-full text-xs font-semibold text-black">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                Generate Notes
                              </span>
                            )}
                            <svg
                              className="w-5 h-5 text-black/30 group-hover:text-black/50 group-hover:translate-x-1 transition-all"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
