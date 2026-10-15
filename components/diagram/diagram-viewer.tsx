'use client';

import { useMemo } from 'react';
import type { DiagramDSL } from '@/lib/schemas/diagram';
import { diagramDSLSchema } from '@/lib/schemas/diagram';
import { renderDiagram } from '@/lib/diagram/svg-renderer';

interface DiagramViewerProps {
  diagram: DiagramDSL;
  className?: string;
}

export function DiagramViewer({ diagram, className = '' }: DiagramViewerProps) {
  const renderResult = useMemo(() => {
    // Validate diagram structure
    const parseResult = diagramDSLSchema.safeParse(diagram);
    if (!parseResult.success) {
      return {
        svg: '',
        width: 0,
        height: 0,
        error: 'Invalid diagram structure: ' + parseResult.error.message,
      };
    }

    // Render to SVG
    return renderDiagram(diagram);
  }, [diagram]);

  if (renderResult.error) {
    return (
      <div className={`bg-red-50 border-2 border-red-200 rounded-md p-6 ${className}`}>
        <div className="flex items-start gap-3">
          <svg
            className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <h3 className="font-semibold text-red-900 mb-1">Diagram Rendering Error</h3>
            <p className="text-sm text-red-700">{renderResult.error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!renderResult.svg) {
    return (
      <div className={`bg-gray-50 border-2 border-gray-200 rounded-md p-6 ${className}`}>
        <div className="text-center text-gray-500">
          <svg
            className="w-12 h-12 mx-auto mb-2 text-gray-300"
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
          <p className="text-sm">No diagram available</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white border-2 border-black rounded-md p-6 overflow-x-auto ${className}`}
      dangerouslySetInnerHTML={{ __html: renderResult.svg }}
    />
  );
}
