# Responsiveness

| Range | Behaviour |
|---|---|
| ≥1280 | Workspace shows all three panes |
| 1024–1279 | Right panel collapses to a drawer |
| 761–1023 | Both sidebars are drawers |
| ≤760 | Single column, 18px gutters, bottom navigation |
| 360 | Minimum supported width |

## Landing hero
- Aspect < 16:9: recompute FOV so the ribbon is never squashed.
- Aspect < .9: grid becomes 2 columns × 3 rows at 88% width.
- ≤760px: hide `#hint`, `#pager` and the bottom centre line.
- Use `100svh`; cap pixel ratio at 2.
- Touch has no hover: tap a card to show its name.
- Eight videos are heavy on phones: serve ≤720p files and use posters on Save-Data.

## App
Tables become stacked rows. Knowledge graph offers pan/pinch and a list view. Test on real iOS and Android devices.
