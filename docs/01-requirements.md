# Requirements

## Functional requirements

### Course
- Create, rename, archive, and delete courses.
- Upload a syllabus.
- Upload supporting documents.
- Automatically extract units, topics, and subtopics.
- Allow users to edit the generated course structure.

### Content
- Generate structured concept content.
- Generate layered explanations.
- Ground content in available course sources.
- Show source references.
- Regenerate individual sections without regenerating everything.
- Save generated content.

### Diagrams
- Automatically decide when a concept benefits from visualization.
- Select an appropriate diagram type.
- Generate a semantic diagram specification.
- Validate the specification.
- Render diagrams interactively.
- Support zoom, pan, selection, and editing.
- Support step-by-step animation where meaningful.
- Support visual themes.
- Export diagrams.

### Academic engines
- Accept structured input.
- Calculate deterministic results.
- Produce machine-readable result data.
- Produce data suitable for charts/diagrams.
- Provide testable edge-case behavior.

### Practice
- Generate MCQs, short answers, long answers, numericals, application questions, coding/debugging questions where applicable.
- Store questions.
- Track attempts and scores.

### Exam evaluation
- Define expected concepts and mark rubrics.
- Evaluate student answers.
- Return score, missing concepts, strengths, weaknesses, and actionable feedback.

### PYQ intelligence
- Ingest previous-year papers.
- Extract questions.
- Map questions to course topics.
- Analyze frequency, recency, difficulty, and coverage.
- Surface preparation priorities without claiming to predict the exam.

### Student model
- Track progress.
- Track weak/strong topics.
- Track practice history.
- Track revision history.
- Recommend next topics and revision.

### Tutor
- Answer course-aware questions.
- Use the course knowledge graph and sources.
- Explain at different depths.
- Generate diagrams/practice when useful.

## Non-functional requirements

- Responsive web experience.
- Accessible UI.
- Strong error handling.
- Secure authentication and authorization.
- Observability for failures and AI calls.
- Reasonable generation latency.
- Cost-aware AI usage.
- Idempotent background processing where applicable.
- Testability of all deterministic academic engines.
- AI regression testing for critical content.

## MVP boundary

MVP should end approximately at the academic engine/diagram stage:

Upload syllabus → parse course → knowledge graph → high-quality content → accurate diagrams → interactive diagrams → deterministic academic calculations → AI explanation.

Do not block MVP on tutor, PYQ intelligence, or advanced personalization.
