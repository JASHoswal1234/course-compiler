# Evaluation & Quality

The product is only successful if generated content is accurate and useful.

## Evaluation layers

### Deterministic software
Use unit/integration tests.

### AI content
Use a fixed evaluation dataset and regression tests.

## Content criteria

- factual accuracy
- completeness
- clarity
- terminology
- source grounding
- absence of contradictions
- appropriate depth

## Diagram criteria

- correct diagram type
- correct nodes
- correct relationships
- correct direction
- readable labels
- no missing essential elements
- valid DSL
- stable rendering

## Numerical criteria

Compare against deterministic engine output.

## Code criteria

Where feasible:
- compile
- run
- execute test cases
- compare output

## Exam evaluation criteria

- correctness
- required concepts
- completeness
- structure
- terminology
- examples
- diagrams where required
- mark allocation

## Golden dataset

Create a permanent OS evaluation set containing representative:
- definitions
- explanations
- diagrams
- algorithms
- numericals
- exam questions

Every significant AI/prompt/model change should run against the dataset.

## Regression rule

An improvement for one topic must not silently degrade unrelated topics.
