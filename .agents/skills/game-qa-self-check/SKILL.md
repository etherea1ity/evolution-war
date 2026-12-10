---
name: game-qa-self-check
description: >-
  Mandatory pre-delivery Quality Assurance (QA) self-check for 2D/2.5D HTML5 browser games.
  Covers gameplay balance & exploit bot-testing, combat state-machine edge cases, visual art
  consistency & alpha cleanliness, animation/gamefeel feedback, and technical/responsive checks.
  ALWAYS read and execute this checklist before presenting any game build, gameplay change,
  or art update to the user.
---

# Game Dev Pre-Delivery QA Self-Check (Gameplay + Art + Tech)

Never hand a game build to the user after only checking `node --check` or running a single happy-path smoke test. Run **all 6 pillars** below and report any failures or fixes transparently.

---

## Pillar 1: Gameplay Balance & Anti-Exploit Simulation (Mandatory Bot Matrix)
For tug-of-war / lane-defense / strategy games, run a headless Node simulation across **all chapters** with **at least 4 distinct player strategies**:
1. **AFK / Passive Player** (spawns nothing):
   - Must **always lose** within a reasonable time (proves enemy pressure exists).
2. **Cheap-Unit Spam Rush** (only spams cheapest unit + special, never evolves, never upgrades income):
   - Must **NOT** trivially beat the entire level in < 40s before the enemy even enters Phase 2 / Era 2! (Catches "early rush cheese" & "meatshield solver trap".)
3. **Greedy Economy / Turtle** (maxes income & turret first, minimal early units):
   - Should feel risky early (castle takes real damage) and pay off strongly in mid/late game.
4. **Balanced Progression Play** (upgrades income, mixes frontline/ranged/heavy, builds castle weapon, evolves when XP ready):
   - Should reliably experience **all core mechanics** (e.g., Stone → Bronze → Gunpowder, Castle Weapon Lv.1/Lv.2, Boss encounter, Special skill) and win in an exciting pacing window (typically 75s–150s, not 20s and not 5min stalemate).

### Gameplay Design Red Flags to Check:
- [ ] **No Early-Rush Bypass:** Can cheap unit spam + early Special melt the enemy castle before the player ever evolves or sees mid/late content?
- [ ] **No Dead / Obsolete Units:** Does every unit slot (frontline, ranged, heavy) have a clear role and cost-efficiency niche? Compare DPS/cost, HP/cost, and range/splash utility.
- [ ] **No Unintended Special Cheese:** Does the Era Special hit the enemy castle directly for huge damage (allowing players to sit back and nuke the castle)? Usually Specials should primarily clear/push troops or deal reduced damage to castles!
- [ ] **No Snowball Death Spiral / Stalemate:** Are unit counts capped or splash-counterable so 60 units don't stack into an unreadable blob or freeze the frame rate?
- [ ] **Fair Enemy Progression & Telegraphing:** Does the enemy deploy era-appropriate units (including Gunpowder enemies when the enemy castle reaches Gunpowder!), and are Bosses/Evolutions clearly telegraphed?
- [ ] **Meaningful Choices:** Does Income upgrade actually pay back its cost within ~12–20s? Does Castle Weapon Lv.2 visibly and mechanically feel worth upgrading?

---

## Pillar 2: Combat Logic, Input & State Machine Edge Cases
Audit the game engine and input handlers line by line:
- [ ] **Click/Hitbox Alignment:** Every clickable world region (e.g., clicking castle roof to build turret) matches the **actual rendered coordinates** in the current layout (`FIELD.leftCastleX`, `roofY`, `object-fit: cover` transform).
- [ ] **State Transitions Clean:** `title → playing → paused → playing → victory/defeat → restart/next` leaves zero stale timers, zero lingering projectiles/particles/banners, zero stuck BGM or muted-state desync.
- [ ] **No Negative Resource / Double-Spend:** Rapidly mashing keys (`1`, `2`, `3`, `B`, `E`, `Q`, `I`) or clicking twice on the same frame cannot spend energy below 0, build duplicate turrets, or skip cooldowns.
- [ ] **Boundary & Targeting Integrity:**
  - Units never walk past the castle or outside `[0, width]` / `[roadTop, roadBottom]`.
  - Dead units (`u.dead === true`) cannot deal damage, fire delayed projectiles, or soak new attacks/projectiles meant for living units.
  - Projectiles spawned right before a unit dies still resolve cleanly (no `NaN` positions or null target crashes).
  - Victory and Defeat cannot trigger on the exact same tick.
- [ ] **Tab-Switch / Lag Spike Safety:** `dt` is clamped (`<= 0.05s`) and `hitstop` never permanently freezes the loop.
- [ ] **Hitbox vs. Visual Sync:** Melee strike damage happens on the **impact frame** (not before windup), and ranged projectiles spawn from the **actual weapon/turret muzzle coordinates** (not the castle's feet!).

---

## Pillar 3: Visual Art Consistency, Alpha Cleanliness & Readability
Never trust a sprite-processing script without inspecting both its alpha statistics and a visual composite!
- [ ] **Programmatic Alpha Integrity Check (EVERY PNG):**
  - Verify `alpha.min() == 0` and reasonable `% transparent` (>15%) on every cutout sprite. Catch accidental **opaque black boxes** (`(0,0,0,255)`) BEFORE ever rendering in browser!
  - Verify against **both dark and light backgrounds** that there are **zero white sticker halos**, zero enclosed interior white pockets (e.g., inside bows/catapults), and zero stray floating specks.
- [ ] **Strict Style / Medium Unity:**
  - Never mix incompatible mediums (e.g., 3D plastic models on 2D paintings, or crude geometric Canvas polygons slapped onto fine hand-inked art).
  - All 3 eras (castles, turrets, player units, enemy units, projectiles, VFX, UI cards) must harmonize with the active art style!
- [ ] **No HUD / World Overlap:**
  - Top pills, HP bars, and bottom command bar must NEVER cover castles, castle doors, walking unit feet, or critical combat lanes.
- [ ] **Instant Friend-vs-Foe & Silhouette Readability:**
  - Player vs. Enemy silhouettes, team colors (e.g., Teal/Gold vs. Crimson), and facing directions must read immediately even in chaotic 15v15 clashes.
- [ ] **No Stale Background Artifacts:**
  - When a castle evolves (Era 0 → 1 → 2) or switches chapters, the old castle/turret must not poke out awkwardly from behind the new one.

---

## Pillar 4: Animation, Gamefeel (Juice) & Audio QA
- [ ] **Readable Combat Phases:** Idle, March, Windup, Strike/Fire, Hit-Flash, Knockback, and Death are all visually distinct.
- [ ] **Hitstop & Shake Restraint:** Hitstop scales by attack weight (light hits = none/tiny, heavy/boss/explosion = crisp brief freeze) and never feels like lag.
- [ ] **Audio Safety:** Audio unlocks cleanly on first user gesture; simultaneous hits have per-sound cooldown/throttling so 10 units hitting at once don't clip/distort the WebAudio output; mute state persists across pause/restart.

---

## Pillar 5: Technical, Offline & Cross-Viewport QA
- [ ] **Zero Syntax & Console Errors:** `node --check` passes on every JS file; no undefined globals or broken DOM IDs.
- [ ] **100% Asset Availability:** Every `src` path referenced in JS/HTML/CSS exists on disk and returns HTTP `200 OK`.
- [ ] **Offline `file://` Compatibility:** Never rely on `getImageData()` on external/cross-origin images or ES modules that fail on `file://` if offline play is required. (Note: `drawImage` to offscreen canvas works on `file://` as long as `getImageData` isn't called.)
- [ ] **Resize & Aspect Ratio Check:** Works cleanly at 1920×1080, 1280×720, and narrow (~960px) windows without broken buttons or clipped HUD text.

---

## Pillar 6: Mandatory Pre-Delivery Verification Gate
Before saying a build is ready, complete and briefly summarize:
1. **Bot Matrix Results** (AFK / Rush / Economy / Balanced across chapters — time, win/loss, era reached, kills).
2. **Asset & Alpha Audit** (all PNG alpha checks + visual inspection of any newly edited/cut sprites or stages on dark + parchment split checkerboards).
3. **UI Craft & Art Direction Gate (`game-ui-craft` + `game-art-direction`)**:
   - Zero mixed-precision icons (no crude geometric SVG next to hand-painted PNG).
   - Strict Top-Left / Top-Right symmetry, unified bottom command deck, framed unit cards, zero scroll-roller alpha fringe or modal border overlap.
   - Natural enemy colors (no full-body red wash), soft torchlight/vignette depth, and unobstructed central combat lane.
4. **Live Rendered Frontend Screenshot Inspection** (capture real `1280×720` screenshots of World Map, Stage Sheet, Battle Screen, Turret Popover, and Victory/Pause Scroll against `http://127.0.0.1:8765/` and visually inspect EVERY screenshot via `read_file` BEFORE delivery!).
5. **Known Limitations / Polish Items** (be honest if something still needs tuning rather than hiding it!).
