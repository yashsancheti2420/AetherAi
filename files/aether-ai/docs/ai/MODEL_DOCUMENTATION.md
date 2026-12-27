# Models
## Bayesian Knowledge Tracing
Per concept: prior `L0`, learn `T`, guess `G`, slip `S`. Starting values (assumptions to fit later): 0.2, 0.15, 0.2, 0.1.

Correct: `P = L(1-S) / [L(1-S) + (1-L)G]`
Wrong: `P = L·S / [L·S + (1-L)(1-G)]`
Then: `L' = P + (1-P)T`

"Mastered" (proposed): L ≥ 0.95 with at least 4 pieces of evidence across 2 sessions.

## Recall
`R = exp(-t/h)`; grow half-life `h` after successful recall, shrink after failure. Schedule when R reaches 0.85.

## Item Response Theory
Add once there is enough response data to calibrate items.

## Digital Twin
Sample study sessions from the learner state many times; report median and 10th–90th percentile ranges.

## LLMs
Model names come from configuration. Record model and prompt version on every output. Multiple choice is scored by code; code answers by sandboxed tests, never on the API host.
