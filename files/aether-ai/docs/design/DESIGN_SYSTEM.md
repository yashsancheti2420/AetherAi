# Design System

## Colour tokens
Dark is the default and matches the reference exactly. Light is derived for AETHER and is not part of the reference.

```css
:root{--bg:#0a0a0b;--ink:#f4f1ea;--mid:#8d8b86;--line:rgba(244,241,234,.14)}
:root[data-theme="light"]{--bg:#f4f1ea;--ink:#0a0a0b;--mid:#5f5d59;--line:rgba(10,10,11,.14)}
```

Status colours (app only, proposed): mastered `#8fbf9f`, in progress `#9db4d6`, needs work `#e0b36a`, error `#e08a7d`, not started `--mid`. Check contrast in both themes and always pair with an icon or label.

## Type
- **Inter Tight** 400/500/600: everything.
- **IBM Plex Mono** 400/500: meta, hints, counters.
- Hero: 400, `clamp(40px,6.7vw,130px)`, tracking `-.055em`, line height 1.
- App scale: 32 / 24 / 18 / 15 / 13 / 11.5px.

## Shape and space
- Spacing: 4px base; page gutter 32px desktop, 18px at ≤760px.
- Buttons: pill (`99px`), 32px desktop height, 44px hit area on touch, 1px border, invert on hover (.2s).
- Cards: hairline border, small radius (8px), no drop shadows.
- Dividers: 1px `--line`.

## Components
Button, PillNav, Input (hairline underline or border), PasswordInput, Checkbox, Tabs, Table, Card, ConceptNode, MasteryBar, EmptyState, Toast, Dialog, Pager, NameTag (ink pill that follows the cursor).

## Logo
The reference triangle mark followed by `AETHER` (600, tracking .09em). Replace the mark when AETHER has its own.
