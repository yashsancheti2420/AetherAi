# AI Evaluation
| Area | Metric | Initial target (proposed) |
|---|---|---|
| Concept extraction | F1 against hand-labelled syllabi | ≥ 0.80 |
| Prerequisite edges | Precision | ≥ 0.75 |
| Retrieval | Recall@5 | ≥ 0.85 |
| Tutor answers | Grounded in sources | ≥ 0.95 |
| Generated questions | Correct key (expert review) | ≥ 0.98 |
| Open-answer grading | Agreement with teachers (weighted kappa) | ≥ 0.70 |
| Mastery model | AUC on next response | ≥ 0.70 |

Keep a versioned gold set; run it in CI for prompt or model changes. Check results by language and level for bias. Teacher corrections become new test cases.
