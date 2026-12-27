# Animations

Keep your original Video Ribbon prompt next to this file as `docs/design/VIDEO_RIBBON.md`. Its CSS, markup and script are the authority for the hero; copy them from there verbatim, then apply only the content changes below.

## Content changes for AETHER
| Reference | AETHER |
|---|---|
| Title "Vante — Craft in Motion" | "AETHER AI — Learn Anything" |
| `CRAFT IN` / `MOTION` | `LEARN ANYTHING` / `FORGET NOTHING` |
| Caption | "A learning system that remembers what you know." |
| START A PROJECT | START LEARNING |
| LET'S TALK / MENU | TEACHER LOGIN / STUDENT LOGIN |
| VISUALS / FILM / MUSIC / EXPERIMENTS | LEARN / PRACTISE / REVISE / TEACH |
| VIEW SHOWREEL | VIEW DEMO |

The new headline is longer, so tune the `-50vw → 76vw` run until both lines cross and exit as the original does.

## Cards (8 AETHER screen recordings)
Land in grid: Knowledge Graph, AI Tutor, Diagnostic, Revision, Teacher Intelligence, Misconception Autopsy.
Ribbon only: Lesson Planner, Learning Lab.
Label unreleased features "Planned". The reference video URLs are placeholders for development only; do not ship them without permission.

## Rules that must not change
1. One smoothed number drives all: `p += (target - p) * .09`.
2. The rail is fixed; only the ribbon slides. 161 points, centripetal Catmull-Rom, 1201-entry arc-length table.
3. Back faces flip `uv.x` so text is never mirrored.
4. FOV 35°; below 16:9 use `atan(.561 / aspect)`.
5. Cards 2.1 × 1.32, gap .03, 28 × 3 segments.

## Timeline
| p | Event |
|---|---|
| 0–.12 | Headline rises 34vh |
| 0–.58 | Lines cross in opposite directions |
| .14–.63 | Ribbon travels the rail |
| .52–.57 | Caption fades |
| exit + .13 | Each card flies to its slot, ease `1-(1-t)^3` |
| .72–.86 | Hairline draws |
| > .86 | Hover shows name pill |

## Fallbacks (added for AETHER)
- Reduced motion or no WebGL: static headline plus poster-image grid; `#track` height becomes auto.
- Screen readers: provide a text list of the eight features.
- Stop the render loop when the hero is off screen; dispose textures on unmount.

## App motion
Framer Motion, 150–250ms, only in response to user actions (open, expand, confirm, graph focus).
