# Diagram Rendering System

## Separation

`diagram-dsl.md` defines what the diagram means.

This document defines how it looks.

## Renderers

Initial:
- SVG renderer
- React Flow renderer for interactive graph/canvas experiences

Possible later renderer:
- Canvas renderer for specialized high-performance scenes

## Themes

### Sketch
- warm cream background
- black hand-drawn outlines
- restrained pastel accents
- slightly imperfect visual character
- generous whitespace

### Clean
- minimal
- professional
- neutral
- technical

### Exam
- high contrast
- print-friendly
- minimal color
- easy to reproduce on paper

### Presentation
- larger elements
- stronger color
- animation-friendly

The semantic DSL must remain unchanged across themes.

## Visual principles

- Readability before decoration.
- Use color to encode meaning, not as noise.
- Keep diagrams sparse.
- Avoid unnecessary gradients/3D effects.
- Maintain strong hierarchy.
- Make relationships visually obvious.

## Layout

Use automatic layout libraries such as ELK/Dagre where appropriate.

Layout must be deterministic for the same semantic input and layout configuration where possible.

## Interaction

Interactive diagrams should support:
- pan
- zoom
- select
- focus
- highlight
- edit labels
- inspect node
- step through animation

## Inspiration

Excalidraw informs the approachable hand-drawn visual language.

OpenFlowKit informs AI-to-diagram interaction and editor concepts.

React Flow informs interactive node/edge rendering.

Mermaid informs interoperable semantic diagram descriptions.

Our renderer and visual identity remain our own.
