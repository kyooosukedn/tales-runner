# Development Session Log

---

## Session 1: 2025-01-26 - Project Setup & Core Systems

### Goal
Build a web-based clone of Tales Runner (Korean MMO racing game) using Three.js

### What Was Built

**Project Foundation:**
- Vite + TypeScript + Three.js setup
- Project structure with systems, entities, UI folders
- Event bus for decoupled communication

**Core Game Systems:**
| File | What It Does |
|------|--------------|
| `Character.ts` | Player entity - capsule mesh with eyes, holds stats and state |
| `CharacterController.ts` | Handles WASD movement, jumping, physics |
| `DashSystem.ts` | Sprint mechanic - gauge drains when dashing, refills when not |
| `FurySystem.ts` | Rage builds when hit, activate with Shift+E for invincibility |
| `CollisionSystem.ts` | Detects hits with obstacles and boost pads |
| `InputSystem.ts` | Captures keyboard input |
| `HUD.ts` | Circular gauges for dash (blue) and rage (red) |

**4 Characters Defined:**
| Character | Speed | Accel | Power | Control | Fury Bonus |
|-----------|-------|-------|-------|---------|------------|
| Charlie | 3 | 3 | 3 | 3 | +5% Duration |
| Ming Ming | 3 | 3 | 2 | 4 | +5% Rage Gain |
| Lina | 1 | 6 | 2 | 5 | +5% Evasion |
| Big Bo | 5 | 2 | 6 | 1 | Faster Recovery |

---

## Session 2: 2025-01-27 - Race System & Character Selection

### Goal
Make it an actual game - add racing mechanics and let players pick characters

### What Was Built

#### 1. Race System (`src/systems/RaceSystem.ts`)

**What it does:**
- Manages the race from start to finish
- Tracks laps and validates them with checkpoints (so you can't cheat)
- Shows countdown, timer, and finish screen

**How it works:**
```
[Waiting] → Press SPACE → [Countdown 3,2,1] → [Racing] → Cross finish 3x → [Finished]
```

**Key code concepts:**
- State machine pattern: `phase` variable tracks current state
- Checkpoint validation: Must pass all 3 checkpoints before finish line counts
- Timer: Accumulates `dt` (delta time) each frame

#### 2. Oval Race Track (in `Game.ts`)

**Replaced the straight test track with a proper oval:**
```
         [Checkpoint 1]
              ↑
    ╭────────────────────╮
    │                    │
    │  ← [CP3]    [CP2]→ │
    │                    │
    ╰────────────────────╯
              ↓
      [Start/Finish Line]
```

**Track elements:**
- 2 straight sections (left going up, right going down)
- 2 curved turns (using RingGeometry)
- Checkerboard finish line
- Yellow checkpoint markers
- Red obstacles, cyan boost pads

#### 3. Race HUD (updated `src/ui/HUD.ts`)

**Added these UI elements:**
- Big countdown numbers center screen (3, 2, 1, GO!)
- Race timer top center (MM:SS.mmm format)
- Lap counter top left ("Lap 1 / 3")
- Finish overlay with final time

#### 4. Character Selection (`src/ui/CharacterSelect.ts`)

**What it does:**
- Full-screen menu before race starts
- Shows all 4 characters as cards
- Each card displays: color, name, stat bars, fury bonus

**Controls:**
- Arrow keys or A/D to navigate
- SPACE or Enter to confirm
- Click also works

**How it integrates:**
```
Game starts → Show CharacterSelect → Player picks → Create Character with that definition → Start race
```

### Files Changed This Session

| File | Change |
|------|--------|
| `src/systems/RaceSystem.ts` | NEW - race state machine, lap tracking, timer |
| `src/ui/CharacterSelect.ts` | NEW - character selection screen |
| `src/core/Game.ts` | Added oval track, integrated race system, added game states (menu/racing) |
| `src/ui/HUD.ts` | Added countdown, timer, lap counter, finish screen |
| `src/utils/constants.ts` | Added race constants (countdown duration, laps, checkpoint sizes) |

### Game Flow Now

```
┌─────────────────┐
│ Character Select│ ← Game starts here
│ (pick 1 of 4)   │
└────────┬────────┘
         │ SPACE
         ▼
┌─────────────────┐
│ Countdown 3,2,1 │ ← Player frozen
└────────┬────────┘
         │ GO!
         ▼
┌─────────────────┐
│ Racing          │ ← 3 laps around oval
│ (timer running) │
└────────┬────────┘
         │ Cross finish 3x
         ▼
┌─────────────────┐
│ Finish Screen   │ ← Shows final time
│                 │
└────────┬────────┘
         │ SPACE
         ▼
   Back to Character Select
```

### How to Run

```bash
cd talesrunner
npm install
npm run dev
# Open http://localhost:5173
```

### Controls

| Key | Action |
|-----|--------|
| W/↑ | Accelerate |
| S/↓ | Brake |
| A/← | Turn left |
| D/→ | Turn right |
| SHIFT | Dash (uses blue gauge) |
| SPACE | Jump / Start race / Restart |
| SHIFT+E | Activate Fury (when both gauges full) |

---

## Next Up

1. [ ] Multiple tracks
2. [ ] P2P multiplayer (PeerJS)
3. [ ] Real character models (Mixamo)
4. [ ] Sound effects

---

## Session 3: 2025-02-03 - Sound, Tracks, Items

### Goal
Add game feel with audio, more content with multiple tracks, and the item system

### What Was Built

#### 1. Sound System (`src/systems/AudioManager.ts`)

**What it does:**
- Synthesized sound effects using Web Audio API (no external audio files needed)
- Plays sounds for all game interactions

**Sounds added:**
| Event | Sound |
|-------|-------|
| Countdown (3, 2, 1) | Beep at different pitches |
| GO! | Triumphant chord |
| Jump | Rising tone |
| Landing | Falling tone |
| Dash start | Rising whoosh |
| Dash exhausted | Low buzz |
| Fury ready | Ascending trill |
| Fury activate | Power-up sound |
| Fury end | Power-down sound |
| Obstacle hit | Impact sound |
| Boost pad | Rising chime |
| Checkpoint | High ping |
| Lap complete | Two-note chime |
| Finish | Victory fanfare |
| Item collect | High chime |
| Item use | Descending tone |

**How it works:**
```typescript
// Events are emitted from various systems
eventBus.emit(GameEvents.JUMP, character);
eventBus.emit(GameEvents.DASH_START, character);
eventBus.emit(GameEvents.OBSTACLE_HIT, character);

// AudioManager listens and plays sounds
eventBus.on(GameEvents.JUMP, () => this.audio.playJump());
```

#### 2. Track System (`src/data/tracks.ts`)

**What it does:**
- Modular track definitions with builder pattern
- Easy to add new tracks without modifying Game.ts

**TrackBuilder utility class:**
- `createGround()` - Green grass plane
- `createStraight()` - Straight track section
- `createCurve()` - 90-degree curved section
- `createFinishLine()` - Checkerboard pattern
- `createObstacle()` - Red obstacle boxes
- `createBoostPad()` - Cyan boost pads
- `createObstaclePattern()` - Multiple obstacles along path

**Two tracks implemented:**

1. **Tutorial Oval** (beginner, 3 laps)
   - Simple oval with straights and curves
   - Few obstacles, generous boost pads

2. **Jack's Beanstalk** (medium, 2 laps)
   - Elevation changes (ascending/descending sections)
   - Brown path color (dirt path aesthetic)
   - More obstacles, tighter layout
   - Figure-8 inspired layout

**Track selection:**
- Added to character select screen
- Use ↑↓ arrows to cycle tracks
- Shows track name, difficulty stars (⭐), and lap count

#### 3. Item System (`src/systems/ItemSystem.ts` + `src/data/items.ts`)

**What it does:**
- Spawn item capsules on track (magenta floating spheres)
- Player collects by touching them
- Press E to use held item
- Items have effects that help (or hurt) gameplay

**3 Items implemented:**

| Item | Icon | Effect | Duration |
|------|------|--------|----------|
| Dash Potion | ⚡ | +50% speed for 3 seconds | 3s |
| Airbag | 🛡️ | Blocks one obstacle hit | Until hit |
| Boots of Speed | 👢 | Max speed until you hit something | Until hit |

**Item spawn logic:**
- Capsules appear at fixed positions on track
- Respawn after 10 seconds
- Rotate and bob when active

**UI:**
- Item slot in bottom-right corner
- Shows held item or active effect
- Glows when effect is active

**Integration with other systems:**
```typescript
// CollisionSystem checks for airbag before applying damage
if (itemSystem.onObstacleHit()) {
  // Airbag blocked! Skip damage
  return;
}

// CharacterController speed is affected by active items
if (itemSystem.getActiveEffect() === 'bootsOfSpeed') {
  character.targetSpeed = 25; // Very fast!
}
```

### Files Changed This Session

| File | Change |
|------|--------|
| `src/systems/AudioManager.ts` | NEW - Web Audio API synthesized sounds |
| `src/data/tracks.ts` | NEW - Track definitions and builder |
| `src/data/items.ts` | NEW - Item definitions |
| `src/systems/ItemSystem.ts` | NEW - Item capsules, collection, usage |
| `src/ui/TrackSelect.ts` | NEW - Standalone track select (not currently used) |
| `src/core/Game.ts` | Integrated audio, tracks, items |
| `src/ui/CharacterSelect.ts` | Added track selection (↑↓ arrows) |
| `src/ui/HUD.ts` | Added item slot display |
| `src/systems/CollisionSystem.ts` | Airbag shield integration |
| `src/core/EventBus.ts` | Added BOOST_PAD event |
| `src/types/index.ts` | Added TrackDefinition, TrackBuildResult |

### Game Flow Now

```
┌─────────────────────┐
│  Character Select   │
│  ← → : Pick char    │
│  ↑ ↓ : Pick track   │ ← NEW!
│  SPACE : Start      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Countdown 3,2,1   │
│   (with audio!)     │ ← NEW!
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│      Racing        │
│ - Collect items ⬛  │ ← NEW!
│ - Press E to use   │ ← NEW!
│ - Sound effects    │ ← NEW!
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Finish Screen    │
│   (victory sound)  │ ← NEW!
└─────────────────────┘
```

### Controls Updated

| Key | Action |
|-----|--------|
| WASD / Arrows | Move |
| SHIFT | Dash |
| SPACE | Jump / Start race |
| E | **Use item** ← NEW! |
| SHIFT+E | Activate Fury |
| ↑↓ (in menu) | Select track ← NEW! |

### Current Game Status

**Completed:**
- ✅ Character selection (4 characters)
- ✅ Track selection (2 tracks)
- ✅ Race system (countdown, laps, timer, finish)
- ✅ Dash + Fury systems
- ✅ Sound effects (all interactions)
- ✅ Item system (3 items)
- ✅ Collision with obstacles and boost pads
- ✅ HUD (gauges, timer, lap counter, item slot)

**Still TODO:**
- ⬜ More tracks (Wonderland, etc.)
- ⬜ More items (missiles, traps, transform)
- ⬜ P2P multiplayer
- ⬜ Real 3D character models (Mixamo)
- ⬜ Main menu
- ⬜ Results screen with rankings
- ⬜ Settings (volume, controls)
