# Product Requirements

## 1. Roles
Student, Teacher, Administrator. Separate interfaces, shared backend. All authorisation is enforced server-side.

## 2. Student requirements
| ID | Requirement | Phase | Accepted when |
|---|---|---|---|
| S1 | Register, verify email, onboard, join class by code or skip | P0 | Independent learners can finish without a class |
| S2 | Dashboard: progress, continue learning, today's plan, recommendations | P0 | Values come from stored data, not placeholders |
| S3 | Curriculum path from PDF/DOCX/PPTX/text/manual entry | P0 | Extracted topics are editable before confirmation |
| S4 | Goal path: objective, level, target, time, language | P0 | Roadmap lists prerequisites; can be regenerated |
| S5 | Diagnostic assessment | P0 | Writes mastery evidence per concept |
| S6 | Learning workspace with 3 panes and tutor actions | P0 | "I Understand" never sets mastery |
| S7 | Contextual tutor | P0 | Detects a missing prerequisite, teaches it, returns |
| S8 | Knowledge graph (React Flow) | P0 | Multiple and cross-subject prerequisites work |
| S9 | Adaptive assessments, 8 question types | P0/P1 | Results show concept-wise performance |
| S10 | Revision centre | P0 | Intervals change with performance |
| S11 | Cognitive profile | P0 basic, P1 | Every estimate links to evidence |
| S12 | Misconception Autopsy | P1 | Tests a hypothesis before recording it |
| S13 | Digital Twin | P2 | Output shows ranges, labelled estimates |
| S14 | Learning Lab | P2 | Uses tested, built-in visualisations |

## 3. Teacher requirements
| ID | Requirement | Phase |
|---|---|---|
| T1 | Register; join or create institution | P0 |
| T2 | Dashboard with class overview | P0 |
| T3 | Classrooms: create, code, students, tabs | P0 |
| T4 | Content upload; review AI material before publishing | P0 |
| T5 | Assignments and submissions; grades editable | P0 |
| T6 | Assessments; inspect answer keys before publishing | P0 |
| T7 | Basic analytics | P0 |
| T8 | Intelligence: heatmap, gaps, risk indicators, interventions | P1 |
| T9 | Lesson planner | P1 |
| T10 | Reports (PDF, CSV) | P1 |

## 4. Common
Notifications, global search, profile and settings, help and support.

## 5. Quality requirements
Responsive from 360px; dark and light themes; WCAG 2.2 AA; classroom data isolation; consent flows for minors.

## 6. Open questions
- What does the "Explore" navigation item do? It has no requirements yet.
- Where do "Students" and "Curriculum" teacher nav items lead: global pages or classroom tabs?
- What is the institutional approval flow for teachers?
- Which age groups and countries at launch? This decides consent work.
- Pricing tiers for the SaaS model.
