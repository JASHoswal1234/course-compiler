# Diagram Engine

## Vision

Build an AI-native academic visualization engine inspired by:
- Excalidraw
- OpenFlowKit
- Mermaid
- Mermaid-to-Excalidraw
- React Flow
- ELK/Dagre
- DrawCMS

Do not build a clone of any one project.

## Core principle

AI controls semantics.

Our software controls layout, rendering, interaction, animation, and visual identity.

## Pipeline

```text
Topic
 ↓
Diagram Planner
 ↓
Academic Diagram DSL
 ↓
Semantic Validation
 ↓
Layout Engine
 ↓
Renderer
 ↓
Interactive Canvas
 ↓
Animation / Explanation
```

## Responsibilities

### Diagram Planner
Chooses whether a diagram is useful and which type best explains the concept.

### DSL
Represents semantic meaning independently from visual implementation.

### Validator
Checks node references, edge references, required fields, semantic constraints, and diagram-specific invariants.

### Layout
Automatically positions elements.

### Renderer
Converts semantic representation into SVG/React Flow/canvas output.

### Interaction
Supports zoom, pan, selection, editing, highlighting, and node-level explanation.

### Animation
Supports step-through explanations where the concept benefits from animation.

## Academic examples

Process states → state machine.

CPU scheduling → Gantt chart.

BFS → animated graph.

Paging → memory layout.

Banker's algorithm → resource allocation graph/table visualization.

Linux architecture → layered architecture.

TCP handshake → sequence diagram.

Binary tree → tree visualization.

SQL JOIN → table/relationship visualization.
