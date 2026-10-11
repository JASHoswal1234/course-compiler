# Content Schema

The content system uses structured objects. Free-form model output is not the application contract.

## ConceptContent

```text
ConceptContent
├── title
├── definition
├── simpleExplanation
├── technicalExplanation
├── prerequisites[]
├── keyPoints[]
├── examples[]
├── applications[]
├── advantages[]
├── disadvantages[]
├── limitations[]
├── commonMistakes[]
├── algorithm
├── pseudocode
├── codeExamples[]
├── examAnswer
├── relatedTopics[]
└── references[]
```

Fields that are not relevant to a topic should be null/empty according to the schema rather than filled with fabricated material.

## Example

```json
{
  "title": "Semaphore",
  "definition": "...",
  "simpleExplanation": "...",
  "technicalExplanation": "...",
  "prerequisites": ["Critical Section", "Concurrency"],
  "keyPoints": [],
  "examples": [],
  "applications": [],
  "advantages": [],
  "disadvantages": [],
  "limitations": [],
  "commonMistakes": [],
  "algorithm": null,
  "pseudocode": null,
  "codeExamples": [],
  "examAnswer": "...",
  "relatedTopics": ["Mutex", "Peterson's Solution"],
  "references": []
}
```

## Rules

- Definitions must be concise and technically accurate.
- Simple explanations must not introduce contradictions.
- Technical explanations should use correct terminology.
- Examples must actually demonstrate the concept.
- Code must be validated where execution is possible.
- Exam answers must be structured according to expected marks/depth.
- Claims derived from course material should retain source references.

The implementation should represent these contracts using TypeScript types and Zod schemas.
