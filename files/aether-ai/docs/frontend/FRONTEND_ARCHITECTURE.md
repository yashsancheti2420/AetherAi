# Frontend Architecture
Next.js (App Router), TypeScript strict, Tailwind with CSS variable tokens, Framer Motion, React Flow, Recharts, three 0.170.0 for the hero.

## Routes
```text
app/
  page.tsx                      landing (ribbon hero)
  student/{login,register}
  student/{dashboard,learning,create-learning-path,tutor,cognitive-profile,
           knowledge-graph,revision,assessments,digital-twin,learning-lab,profile}
  student/learning/[learningPathId]
  teacher/{login,register,dashboard,classrooms,content,lesson-planner,
           assignments,assessments,intelligence,reports,settings}
  teacher/classrooms/[classId]/students/[studentId]
  admin/
```
Use route groups to keep public auth pages outside the protected layouts.

## Folders
`components/{ui,landing,student,teacher,learning,knowledge-graph,assessments,charts}`, `services/` (typed API client), `hooks/`, `contexts/`, `types/`, `lib/`.

## Hero component
`components/landing/RibbonHero/` with `RibbonHero.tsx` (client only, dynamic import), `scene.ts`, `path.ts`, `shaders.ts`, `hero.module.css`. Install `three@0.170.0` from npm instead of the CDN import map. The effect must remove listeners, cancel the frame loop and dispose geometry, textures and videos.

## Data and state
Server state through one API client with TanStack Query (proposed). Local UI state in React. Types generated from the FastAPI OpenAPI schema.

## Security
Route guards are only for user experience; the backend authorises every request. Sanitise rendered Markdown and maths. No secrets in `NEXT_PUBLIC_*`.
