# Robo Raid

[Back to README](../README.md) · [Developer guide](DEVELOPPEMENT.md) · [Sprites and Ply2D](../vendor/ply2d/README.md)

Robo Raid is a pixel art first-person shooter. Infiltrate a neon-lit robot factory and fight your way to the elevator on each of three floors. The game uses raycasting to draw the corridors. Ply2D renders the original voxel models for robots, pickups, and your weapon, just as it does for the planes in Sky Bandits. Launch the game with the [#raid](https://sambel.github.io/crash-club/#raid) fragment.

## Controls

| Action | Keyboard and mouse | Touchscreen | Gamepad |
| --- | --- | --- | --- |
| Move | WASD (ZQSD on AZERTY) or ↑ ↓ | Touch with your left thumb to bring up the joystick under it | Left stick |
| Aim | Mouse with pointer lock or ← → | Drag on the right half of the screen | Right stick |
| Fire | Hold the left mouse button or Space | Hold TIR | Right trigger or A |
| Slide | Shift | GLISSER | Left trigger or B |
| Pause and view the floor plan | M, Escape or P | Tap the minimap or Ⅱ | Back / Select or Start |

Play in landscape on a phone. The first click locks the pointer without firing. Escape releases it and pauses the game. If the browser blocks pointer lock, hold the mouse button and drag to aim. On a gamepad, press A or Start to begin or advance past a results screen.

## Finding your way

Press **M** or tap **PLAN** to pause and inspect the floor. The cyan arrow shows your position and facing direction. Rooms brighten as you explore. Pink dots mark active robots with a clear line of sight to you, and green crosses mark health pickups in explored rooms. The gold diamond points to the keycard (or its guardian), then to the elevator. Press **M** again or select **REPRENDRE** to resume.

Watch the portrait beside the health bar. The pilot flinches toward incoming fire, wears a bandage at 65 HP or less, and gets a red warning frame below 30 HP. A kill or a health pickup earns a quick grin.

## Rules

- **Floors.** The keycard opens the red-striped door. Reach the gold elevator to finish the floor. On the third floor, the guardian carries the keycard.
- **Weak spots.** Hits on glowing robot parts such as eyes, visors, sensors, and gun muzzles deal triple damage. The crosshair turns gold over a weak spot. A shot hits the visible sprite at the center of the screen, with a tolerance of 3 pixels (7 on touchscreens). A crate in front of a robot shields it.
- **Plasma shots.** A cyan ball leaves the muzzle and bursts on impact. The game locks in the aimed pixel as you fire, so you can turn toward the next robot while the shot travels. The cannon kicks up and settles without moving your aim. A hit knocks a drone back farther than a sentry. The guardian barely moves.
- **Cannon heat.** Each shot heats up the weapon. In the gold zone between 60% and 92% heat, shots deal double damage. At 100%, the cannon overheats and locks up for about 1.3 seconds. Its cells change from cyan to gold to red.
- **Sliding.** A quick burst of speed makes you briefly invulnerable. A near miss from an enemy shot during a slide earns 25 dodge points.
- **Robots.** Drones circle you and fire rapidly. A sentry stops, lights up its cannon, then fires a slow shot you can dodge. The chrome sentry on floor 2 absorbs hits (PING) unless you strike a glowing part. The guardian on floor 3 fires a fan of shots, calls in drones at half health, and speeds up when close to destruction.
- **Alarm.** On floors 1 and 2, picking up the keycard triggers an alarm. Drones emerge from vents at least three tiles away from you.
- **Red barrels.** Chain reactions set off explosions 0.12 seconds apart. The blasts damage both you and the robots.
- **Scoring.** Destroy robots less than 2.8 seconds apart to build a score multiplier of up to ×8. A finishing shot to a weak spot earns 50% extra. Each floor awards one star for beating the target time, one for at least 55% accuracy, and one for taking at most 30 damage. Each star is worth 500 points. Each second under the target time earns another 10 points.
- **Defeat.** Retry the floor with the score you had when you entered it. The browser saves your high score under `raidRecord` when you finish a floor, lose, or return to the menu.

## Source files

| File | Role |
| --- | --- |
| [raid.html](../raid.html) | Template for the title screen, HUD, touch controls, pause menu, and results screen. |
| [raid.js](../raid.js) | Game engine covering textures, floors (`LEVELS`), raycasting, sprites, AI, weapons, sound, and input. |
| [robots.js](../robots.js) | Voxel models (`drone`, `walker`, `guardian`, pickups, crate, barrel, weapon), sprite cache, and menu cover art. |

### Rendering

`render()` casts one ray per column of a low-resolution buffer, roughly 480 × 270 in landscape, then projects the floor and ceiling pixel by pixel. Doors slide along the center of their tile. Fog thickens in steps (`BAND`), much like Ply2D lighting. Glowing pixels shine through almost unchanged. Each floor has its own fog color and neon accent in `MOODS`. The game regenerates textures when the floor loads.

`drawSprites()` sorts robots, pickups, projectiles, and debris from farthest to nearest. For each robot, it calls `Robots.sprite(type, angle, image)` with the actual viewing angle relative to the player. It draws the sprite column by column, using `zbuf` to hide parts behind walls. The same pass records which sprite is under the crosshair and whether that pixel glows. This lets the game detect hits down to the pixel.

`Robots.sprite()` rounds the angle to one of 16 directions and caches up to 420 images. `prewarm()` generates them at the start of the floor to prevent stutters. On a finishing hit, `spread` briefly separates the voxel slices. Then `shatter()` samples the visible sprite to pick the color and height of each piece of armor. The pieces carry the last hit’s momentum and bounce off the floor and walls.

### Add or edit a floor

A map is a list of equal-length strings enclosed by walls.

| Symbol | Meaning |
| --- | --- |
| `#` `=` `%` `&` `@` `\|` | Panel, neon, screen, pipe, hazard, and elevator walls |
| `D` `K` | Regular door, keycard door. Always place each between two walls. |
| `E` | Elevator floor marking the exit |
| `P` | Starting position facing the first open tile in order of east, south, west, then north |
| `d` `w` `m` `G` | Drone, sentry, chrome sentry, guardian |
| `h` `c` `s` | Health, keycard, overcharge |
| `b` `x` `v` | Explosive barrel, crate, alarm vent |

`python3 tests/check.py` checks that walls enclose each floor and flank each door. It also checks that you can reach the keycard without passing through `K`, that the elevator is only accessible through `K`, and that every robot, pickup, and obstacle is reachable.

### Edit a robot

The model builders in [robots.js](../robots.js) fill a voxel volume with `fillBox`, `fillSphere`, and `fillCylinder`. The front faces −Y, up is +Z, and the pivot sits at ground level. Passing `true` as the last argument makes a voxel glow and marks it as a weak spot. A wall is 50 voxels tall. After editing a robot, rebuild and check its front, side, and rear views in the game.

## Verification

```sh
python3 build.py
python3 tests/check.py
npm test
```

The browser test launches Robo Raid, moves forward, fires, slides, pauses, resumes, and returns to the arcade while checking for console errors. To check game feel, play at least one floor with a keyboard and mouse, then again on a touchscreen in landscape.
