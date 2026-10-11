# Academic Diagram DSL

The Academic Diagram DSL is the canonical semantic representation of every generated diagram.

## Core Principle

The DSL represents **what the diagram means**, not how it looks. Rendering is the responsibility of the rendering system (see `10-rendering-system.md`).

---

## Base Schema

All diagrams share this base structure:

```typescript
interface DiagramDSL {
  version: string;              // "1.0"
  type: DiagramType;
  title: string;
  nodes: Node[];
  connections: Connection[];
  annotations: Annotation[];
  animation: AnimationSequence | null;
  metadata?: Record<string, unknown>;
}

type DiagramType =
  | 'flowchart'
  | 'state-machine'
  | 'architecture'
  | 'tree'
  | 'graph'
  | 'gantt'
  | 'sequence'
  | 'memory-layout'
  | 'concept-map'
  | 'resource-allocation'
  | 'timeline';              // future

interface Node {
  id: string;                   // unique within diagram
  label: string;
  kind: string;                 // semantic type (varies by diagram type)
  description?: string;
  metadata?: Record<string, unknown>;
  styleHint?: string;           // optional rendering hint
}

interface Connection {
  id: string;                   // unique within diagram
  from: string;                 // node ID
  to: string;                   // node ID
  label?: string;
  relationship?: string;        // semantic relationship type
  directed?: boolean;           // default true
  styleHint?: string;
}

interface Annotation {
  id: string;
  content: string;
  targetNodeIds?: string[];
  targetConnectionIds?: string[];
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

interface AnimationSequence {
  steps: AnimationStep[];
}

interface AnimationStep {
  highlightNodes?: string[];
  highlightConnections?: string[];
  annotations?: Annotation[];
  explanation: string;
  duration?: number;            // milliseconds, default 2000
}
```

---

## Diagram Type Specifications

### 1. Flowchart

**Purpose:** Sequential processes, algorithms, decision flows

**Node Kinds:**
- `start` — Entry point (required, exactly one)
- `end` — Exit point (required, at least one)
- `process` — Processing step
- `decision` — Conditional branch
- `input-output` — I/O operation
- `subprocess` — Reference to another process

**Validation Rules:**
- Must have exactly one `start` node
- Must have at least one `end` node
- `decision` nodes must have 2+ outgoing connections
- All nodes except `end` must have outgoing connections
- No cycles unless explicitly modeling loops

**Example:**
```json
{
  "version": "1.0",
  "type": "flowchart",
  "title": "CPU Scheduling Decision",
  "nodes": [
    {"id": "start", "label": "Start", "kind": "start"},
    {"id": "check", "label": "Ready queue empty?", "kind": "decision"},
    {"id": "idle", "label": "CPU idle", "kind": "process"},
    {"id": "dispatch", "label": "Dispatch process", "kind": "process"},
    {"id": "end", "label": "End", "kind": "end"}
  ],
  "connections": [
    {"id": "c1", "from": "start", "to": "check", "directed": true},
    {"id": "c2", "from": "check", "to": "idle", "label": "Yes"},
    {"id": "c3", "from": "check", "to": "dispatch", "label": "No"},
    {"id": "c4", "from": "idle", "to": "end"},
    {"id": "c5", "from": "dispatch", "to": "end"}
  ],
  "annotations": [],
  "animation": null
}
```

---

### 2. State Machine

**Purpose:** State transitions, process lifecycle, protocol states

**Node Kinds:**
- `initial` — Initial state (required, exactly one)
- `state` — Regular state
- `final` — Final/terminal state (optional)

**Connection Relationships:**
- `transition` — State change trigger

**Validation Rules:**
- Must have exactly one `initial` node
- All connections must have labels (transition triggers)
- Connections are directed
- States may have self-loops

**Example:**
```json
{
  "version": "1.0",
  "type": "state-machine",
  "title": "Process States",
  "nodes": [
    {"id": "new", "label": "New", "kind": "initial"},
    {"id": "ready", "label": "Ready", "kind": "state"},
    {"id": "running", "label": "Running", "kind": "state"},
    {"id": "waiting", "label": "Waiting", "kind": "state"},
    {"id": "terminated", "label": "Terminated", "kind": "final"}
  ],
  "connections": [
    {"id": "c1", "from": "new", "to": "ready", "label": "admitted"},
    {"id": "c2", "from": "ready", "to": "running", "label": "scheduler dispatch"},
    {"id": "c3", "from": "running", "to": "ready", "label": "interrupt"},
    {"id": "c4", "from": "running", "to": "waiting", "label": "I/O or event wait"},
    {"id": "c5", "from": "waiting", "to": "ready", "label": "I/O or event completion"},
    {"id": "c6", "from": "running", "to": "terminated", "label": "exit"}
  ],
  "annotations": [],
  "animation": null
}
```

---

### 3. Architecture

**Purpose:** System layers, component relationships, hierarchies

**Node Kinds:**
- `layer` — Architectural layer
- `component` — System component
- `service` — Service/module
- `database` — Data store
- `external` — External system

**Connection Relationships:**
- `depends-on` — Dependency
- `calls` — Synchronous call
- `sends` — Asynchronous message
- `contains` — Containment/composition

**Validation Rules:**
- Connections may be directed or undirected
- No strict structural requirements (flexible)
- `contains` relationships should not create cycles

**Example:**
```json
{
  "version": "1.0",
  "type": "architecture",
  "title": "Linux Kernel Architecture",
  "nodes": [
    {"id": "userspace", "label": "User Space", "kind": "layer"},
    {"id": "syscall", "label": "System Call Interface", "kind": "layer"},
    {"id": "kernel", "label": "Kernel", "kind": "layer"},
    {"id": "hardware", "label": "Hardware", "kind": "layer"}
  ],
  "connections": [
    {"id": "c1", "from": "userspace", "to": "syscall", "relationship": "calls"},
    {"id": "c2", "from": "syscall", "to": "kernel", "relationship": "calls"},
    {"id": "c3", "from": "kernel", "to": "hardware", "relationship": "depends-on"}
  ],
  "annotations": [],
  "animation": null
}
```

---

### 4. Tree

**Purpose:** Hierarchies, decision trees, file systems, binary trees

**Node Kinds:**
- `root` — Root node (required, exactly one)
- `internal` — Internal node
- `leaf` — Leaf node

**Validation Rules:**
- Must have exactly one `root` node with no incoming connections
- Must be acyclic (no cycles allowed)
- Must be connected (all nodes reachable from root)
- Each node except root must have exactly one incoming connection (parent)

**Example:**
```json
{
  "version": "1.0",
  "type": "tree",
  "title": "Binary Search Tree",
  "nodes": [
    {"id": "n50", "label": "50", "kind": "root"},
    {"id": "n30", "label": "30", "kind": "internal"},
    {"id": "n70", "label": "70", "kind": "internal"},
    {"id": "n20", "label": "20", "kind": "leaf"},
    {"id": "n40", "label": "40", "kind": "leaf"},
    {"id": "n60", "label": "60", "kind": "leaf"},
    {"id": "n80", "label": "80", "kind": "leaf"}
  ],
  "connections": [
    {"id": "c1", "from": "n50", "to": "n30", "label": "left"},
    {"id": "c2", "from": "n50", "to": "n70", "label": "right"},
    {"id": "c3", "from": "n30", "to": "n20", "label": "left"},
    {"id": "c4", "from": "n30", "to": "n40", "label": "right"},
    {"id": "c5", "from": "n70", "to": "n60", "label": "left"},
    {"id": "c6", "from": "n70", "to": "n80", "label": "right"}
  ],
  "annotations": [],
  "animation": null
}
```

---

### 5. Graph

**Purpose:** General graphs, networks, relationships, dependencies

**Node Kinds:**
- `node` — Generic node (no semantic restriction)

**Connection Relationships:**
- `edge` — Generic edge
- `weighted` — Weighted edge (include weight in metadata)

**Validation Rules:**
- Flexible structure (cycles allowed, disconnected components allowed)
- Connections may be directed or undirected

**Example:**
```json
{
  "version": "1.0",
  "type": "graph",
  "title": "Deadlock Resource Allocation",
  "nodes": [
    {"id": "p1", "label": "Process 1", "kind": "node"},
    {"id": "p2", "label": "Process 2", "kind": "node"},
    {"id": "r1", "label": "Resource A", "kind": "node"},
    {"id": "r2", "label": "Resource B", "kind": "node"}
  ],
  "connections": [
    {"id": "c1", "from": "r1", "to": "p1", "label": "allocated", "directed": true},
    {"id": "c2", "from": "p1", "to": "r2", "label": "requests", "directed": true},
    {"id": "c3", "from": "r2", "to": "p2", "label": "allocated", "directed": true},
    {"id": "c4", "from": "p2", "to": "r1", "label": "requests", "directed": true}
  ],
  "annotations": [
    {"id": "a1", "content": "Circular wait detected!", "position": "center"}
  ],
  "animation": null
}
```

---

### 6. Gantt Chart

**Purpose:** Scheduling timelines, CPU scheduling visualization

**Node Kinds:**
- `process` — Scheduled entity
- `timeslot` — Time interval

**Node Metadata:**
- `startTime` (number)
- `endTime` (number)
- `duration` (number)

**Validation Rules:**
- All nodes must have `startTime` and `endTime` metadata
- `endTime` must be greater than `startTime`
- Connections optional (can show dependencies)

**Example:**
```json
{
  "version": "1.0",
  "type": "gantt",
  "title": "FCFS Scheduling",
  "nodes": [
    {"id": "p1", "label": "P1", "kind": "process", "metadata": {"startTime": 0, "endTime": 4}},
    {"id": "p2", "label": "P2", "kind": "process", "metadata": {"startTime": 4, "endTime": 7}},
    {"id": "p3", "label": "P3", "kind": "process", "metadata": {"startTime": 7, "endTime": 10}}
  ],
  "connections": [],
  "annotations": [
    {"id": "a1", "content": "Total time: 10ms", "position": "bottom"}
  ],
  "animation": null
}
```

---

## Animation Schema

Animation enables step-by-step explanations of diagrams.

```typescript
interface AnimationSequence {
  steps: AnimationStep[];
}

interface AnimationStep {
  highlightNodes?: string[];        // node IDs to highlight
  highlightConnections?: string[];  // connection IDs to highlight
  annotations?: Annotation[];       // temporary annotations for this step
  explanation: string;              // narration text
  duration?: number;                // milliseconds to display step (default 2000)
}
```

**Example: BFS Animation**
```json
{
  "animation": {
    "steps": [
      {
        "highlightNodes": ["start"],
        "explanation": "Begin at the start node",
        "duration": 2000
      },
      {
        "highlightNodes": ["start", "a", "b"],
        "highlightConnections": ["c1", "c2"],
        "explanation": "Visit all neighbors of start node",
        "duration": 2000
      },
      {
        "highlightNodes": ["a", "c"],
        "highlightConnections": ["c3"],
        "explanation": "Visit neighbors of node A",
        "duration": 2000
      }
    ]
  }
}
```

---

## Validation Implementation

### Common Validations (All Types)

```typescript
function validateDiagram(dsl: DiagramDSL): ValidationResult {
  // 1. All node IDs must be unique
  // 2. All connection IDs must be unique
  // 3. Connection endpoints must reference existing nodes
  // 4. Version must be "1.0"
  // 5. Type must be valid DiagramType
  // 6. Title must be non-empty
  // 7. Animation step references must point to existing nodes/connections
}
```

### Type-Specific Validators

```typescript
interface DiagramValidator {
  validateStructure(dsl: DiagramDSL): ValidationResult;
  validateSemantics(dsl: DiagramDSL): ValidationResult;
}

class FlowchartValidator implements DiagramValidator {
  // Enforce: exactly 1 start, ≥1 end, decision nodes have 2+ outgoing
}

class StateMachineValidator implements DiagramValidator {
  // Enforce: exactly 1 initial, all transitions labeled
}

// ... other validators
```

---

## Future Diagram Types

The following types are planned but not yet specified:

- `sequence` — Sequence diagrams (UML-style)
- `memory-layout` — Memory visualization (stack, heap, paging)
- `concept-map` — Knowledge graph visualization
- `resource-allocation` — Banker's algorithm visualization
- `timeline` — Historical timeline

These will be added when their use cases emerge during implementation.

---

## Rendering Independence

The DSL must remain independent of rendering technology. Renderers (SVG, React Flow, Canvas) consume the DSL and produce visual output according to themes (see `10-rendering-system.md`).

**The DSL specifies semantics. Renderers specify pixels.**

---
