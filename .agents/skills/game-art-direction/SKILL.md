---
name: game-art-direction
description: |
  Locked 2D Art Direction & Visual Polish Skill for Evolution War (进化战争).
  Adapted from open-source `game-art-director` (AlterLab_GameForge) to enforce strict visual
  consistency across the Pure `03-钢笔线描` Antique Japanese Dip-Pen & Watercolor Parchment style.
  ALWAYS read before generating, editing, or reviewing any game art, UI sprites, lighting, or VFX.
---

# Game Art Direction Skill (进化战争 · 03-钢笔线描 美术总监规范)

## 1. Visual Pillar & Locked Style Identity
- **Art Style**: **100% Pure `03-钢笔线描`** — Antique Japanese dip-pen crosshatching ink linework (`#241b17` dark sepia, never pure `#000000`) layered with translucent, muted warm watercolor washes on aged parchment.
- **Locked Invariants (NEVER Alter Without Explicit User Approval)**:
  - Keep the existing **World Map (`world_map.png`)** layout and **Battlefield `1760×720` scrollable background (`bg_wide.jpg`)** intact.
  - Keep **enemy colors natural**: NEVER wash enemy bodies/skin/armor/vehicles in solid red or draw loud red ground circles. Distinguish enemies ONLY via subtle crimson cloth accents (headbands, sashes, tiny vehicle pennants) + clean slim team HP bars.

---

## 2. Canonical Color Token System
| Role | Hex / Range | Usage |
|------|-------------|-------|
| **Primary Ink** | `#241b17` – `#362418` | All dip-pen outlines, crosshatching, UI borders, serif typography |
| **Warm Parchment** | `#f7ebd0` / `#eedcb6` / `#e2cca0` | UI panels, scrolls, unit cards, highlights |
| **Allied Teal-Jade** | `#257a72` – `#43a396` | Player flags, headbands, HP bar, friendly accents |
| **Enemy Crimson** | `#9c2922` – `#c4443a` | Enemy cloth accents, vermilion woodblock CTAs, wax seals |
| **Antique Brass / Gold** | `#c9922b` – `#ebd078` | Rivets, star wax seals, ready glows, evolution crests |
| **Twilight Slate** | `#5a566e` – `#3d3a52` | Distant mountain shadows, subtle vignette framing |

---

## 3. Depth, Lighting & Environmental Polish Rules
A flat sticker-on-paper battlefield feels amateur. Elevate visual depth using restrained, painterly layers:
1. **Warm Torchlight Pools**: Soft breathing amber-gold radial glow around background stone braziers and castle torches (subtle `0.12–0.22` additive warmth, never neon).
2. **Ambient Atmosphere**: Gentle slow-drifting firefly embers / parchment dust motes in the upper air + subtle soft-sepia corner vignette framing the battlefield like a museum illustration.
3. **Ground Persistence & Contact**: Soft elliptical ground shadows anchored tightly under every unit's feet and castle base; subtle arrow shafts / impact dust / scorched marks grounded on the road plane.
4. **Line-Weight & Scale Hierarchy**:
   - **Castles**: Heroic focal landmarks (`275–295px` tall), crisp thicker outer ink (`~2.4px`) + fine inner crosshatching.
   - **Units**: Bold readable silhouettes (`95–125px` visible height), clear size hierarchy (`Melee/Ranged < Heavy < Boss`).
   - **VFX**: Sumi-e calligraphy ink arcs, dip-pen impact hatching, layered watercolor smoke puffs — ZERO glossy orange cartoon stars or neon lasers.

---

## 4. Asset Generation & Cutout Hygiene Rules
1. **Pure `#FFFFFF` Flat White Background**: Every generated UI icon, castle, or sprite MUST be painted on pure solid white with ZERO text, ZERO borders, ZERO floor shadows.
2. **Mandatory Alpha & Contact-Sheet Audit**:
   - Flood-fill outer background + knock out enclosed white pockets (inside bows, handles, rings) + decontaminate 1–2px light edge halos.
   - ALWAYS inspect every new asset on a **dark charcoal + warm parchment split checkerboard** via `read_file` before wiring into code.
3. **Same-Hand Consistency**: Generate companion UI icons (e.g., Gold Pouch, Income, Evolve, Turret, Special Seal, Pennants, Card Frames) in **one unified sprite sheet** whenever possible so stroke weight, paper grain, and watercolor palette match 100%.
