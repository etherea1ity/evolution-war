---
name: game-ui-craft
description: |
  Production-grade 2D Illustrated Game UI & HUD Craft Skill for Evolution War (进化战争).
  Adapted from open-source `game-ui-design` (omer-metin/skills-for-antigravity) and `ui-ux-pro-max`
  principles, tailored strictly to Antique Japanese Dip-Pen & Warm Watercolor Parchment craft.
  ALWAYS read and apply before designing, auditing, or modifying any HUD, modal, button, badge, or screen.
---

# Game UI & HUD Craft Skill (进化战争 · 手绘钢笔线描 UI 规范)

## 1. Core Design Philosophy (Adapted from Open-Source `game-ui-design`)
Every UI element must simultaneously satisfy **three pillars**:
1. **Nintendo-Level Clarity & Restraint**: One glance (< 0.5s) communicates HP, Gold, Income, Evolution readiness, and Unit affordability. Never clutter with redundant labels, debug jargon, or stacked text lines.
2. **100% Diegetic Material Unity (Zero "Web-Page" Feel)**: Every container, meter, icon, button, and modal must feel physically crafted from the game's world — **antique washi parchment, sumi-e dip-pen ink, carved vermilion woodblock seals, aged brass rivets, and dark walnut scroll rollers**.
3. **Competitive Battlefield Readability**: Protect the central combat lane (`y: 340–530`). Never float tooltips, range pills, or oversized banners over active fighting units.

---

## 2. Hard Visual Rules & Anti-Patterns ("Sharp Edges" — Strictly Forbidden!)
NEVER ship any UI containing these prototype/AI tells:
- ❌ **Mixed-Precision Iconography**: NEVER place a crude geometric SVG (e.g., flat triangle flag, simple circle arrow) next to a richly crosshatched hand-painted PNG (e.g., `ui_gold_pouch.png`, `ui_tower_ico.png`). Every primary HUD icon MUST share the exact same hand-inked dip-pen + watercolor line weight and shading density.
- ❌ **Flat CSS Geometric Shapes as HUD Panels**: NEVER use plain `clip-path` beige trapezoids, bare CSS rounded rectangles, or flat linear-gradient HP bars without tactile ink framing, subtle parchment grain/border hierarchy, and physical end-caps.
- ❌ **Floating Unanchored Text on Bare Parchment**: Every unit card, button, and top-rail country label must have clear figure-ground separation (framed unit cards, subtle ink-bordered badges, high-contrast backing over dark map oceans).
- ❌ **Dual/Overlapping Button States**: Never allow two state labels (e.g. XP text + Ready CTA) to render simultaneously when disabled, paused, or defeated.
- ❌ **Scroll/Modal Border Collisions**: Modal headers, close `×` buttons, and bottom actions MUST sit cleanly INSIDE the inner decorative scroll frame with ≥ 12px breathing room; wooden scroll rollers MUST have zero light-grey alpha fringe.
- ❌ **World-Space UI Clipping**: Range labels and tooltips must stay clamped inside the visible viewport and never clip off the left/right edges when panning.

---

## 3. Canonical Layout & Zoning Architecture (Battle Screen)
1. **Top Bar (Strict Left-Right Symmetry)**:
   - **Top-Left & Top-Right**: Mirror-symmetric faction banners containing ONLY `[Hand-Inked War Pennant] + [Era Title] + [Numeric HP] + [Framed Watercolor HP Bar]`. Keep top corners slim so the sky & castles breathe.
   - **Top-Center**: Compact antique watch/scroll strip (`[Hourglass] [00:00] [1×/2×] [Pause] [Map] [Audio]`) + miniature double-roller battlefield minimap directly underneath.
2. **Bottom Command Deck (3 Clear Functional Zones on Unified Illustrated Dock)**:
   - **Zone 1 (Bottom-Left — Economy & Progression)**: `[Gold Pouch + Live Count/Rate]` | `[Income Upgrade]` | `[Era Evolution]` — all three sharing identical hand-inked watercolor craft, unified baseline, unified charge-bar height, and clear ready-state glow.
   - **Zone 2 (Bottom-Center — Unit Cards)**: 3 framed antique washi unit cards where each warrior portrait breaks slightly above the top frame (heroic depth), with a crisp bottom nameplate + bronze/teal cost seal + subtle charge fill when unaffordable.
   - **Zone 3 (Bottom-Right — Defense & Active)**: `[Castle Turret Rack + 3-Slot Pips]` (+ `[Meta Special Wax Seal]` only when unlocked).
3. **Interactive State Matrix (Mandatory for Every Button)**:
   - `Default`: Crisp sepia ink border, warm parchment surface, clear readability.
   - `Hover`: Subtle `-2px` lift + warm gilded highlight (never harsh neon glow).
   - `Ready / Affordable Highlight`: Distinct antique vermilion or warm gold-leaf seal pulse.
   - `Disabled / Unaffordable`: Desaturated ink-wash tone with live progress bar showing how close to affordable (`--fill` / `--pct`), remaining 100% legible.
   - `Pressed`: Tactile `+1px` press-down with compressed shadow.

---

## 4. Mandatory Pre-Delivery UI Validation Checklist
Before marking any UI change done, capture live `1280×720` (and narrow `860×640`) screenshots and verify EVERY item by eye:
1. [ ] Are ALL icons in the bottom deck and top bar at **identical hand-inked visual precision** (zero leftover crude SVGs)?
2. [ ] Are Top-Left and Top-Right HUD banners **100% symmetrical** and cleanly framed?
3. [ ] Do the 3 unit cards look like **crafted collectible game cards**, not bare text on translucent rectangles?
4. [ ] Do World Map, Stage Sheet, Pause, Victory, and Defeat modals have **zero border overlaps, zero roller alpha halos, and equal-height cards**?
5. [ ] Is the central battlefield lane **100% unobstructed** by tooltips, range labels, or banners?
