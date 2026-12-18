# Robo Raid

[Back to README](../README.md) · [Developer guide](DEVELOPPEMENT.md) · [Sprites and Ply2D](../vendor/ply2d/README.md)

Robo Raid is a pixel art first-person shooter. Infiltrate a neon-lit robot factory and fight your way to the elevator on each of six floors, including an open-air yard at sunset and a rooftop at night. Five floors end with a boss. The game uses raycasting to draw the corridors. Ply2D renders the original voxel models for robots, pickups, and your weapon, just as it does for the planes in Sky Bandits. Launch the game with the [#raid](https://sambel.github.io/crash-club/#raid) fragment.

## Controls

| Action | Keyboard and mouse | Touchscreen | Gamepad |
| --- | --- | --- | --- |
| Move | WASD (ZQSD on AZERTY) or ↑ ↓ | Touch with your left thumb to bring up the joystick under it | Left stick |
| Aim, including up and down | Mouse with pointer lock or ← → | Drag on the right half of the screen in any direction | Right stick |
| Fire | Hold the left mouse button or F | Hold TIR | Right trigger or RB |
| Jump | Space | SAUT | A |
| Slide | Shift | GLISSER | Left trigger, LB or B |
| Pause and view the floor plan | M, Escape or P | Tap the minimap or Ⅱ | Back / Select or Start |

Play in landscape on a phone. The first click locks the pointer without firing. Escape releases it and pauses the game. If the browser blocks pointer lock, hold the mouse button and drag to aim. On a gamepad, press A or Start to begin or advance past a results screen. With touch or a gamepad, aim assist gently pulls the crosshair toward the visible robot nearest the center, more firmly while firing. It stays off with a mouse.

## Finding your way

Press **M** or tap **PLAN** to pause and inspect the floor. The cyan arrow shows your position and facing direction. Rooms brighten as you explore. Pink dots mark active robots with a clear line of sight to you, and green crosses mark health pickups in explored rooms. The gold diamond points to the keycard (or its guardian), then to the elevator. Press **M** again or select **REPRENDRE** to resume.

Watch the portrait beside the health bar. The pilot flinches toward incoming fire, wears a bandage at 65 HP or less, and gets a red warning frame below 30 HP. A kill or a health pickup earns a quick grin.

## Rules

- **Floors.** The keycard opens the red-striped door. Reach the gold elevator to finish the floor. On boss floors, the boss carries the keycard and drops it when destroyed. Damage you take rises by 10% per floor, up to 50% more on the last one.
- **The yard.** Floor 2 takes place outdoors between stacks of shipping containers and brick warehouses. The sky replaces the ceiling, with a striped setting sun, clouds, stars, and the factory skyline. A warm haze swallows the distance, and grass grows over the asphalt. The freight elevator waits behind the keycard door. Floor 5 returns outdoors on the roof at night, under a pale moon, with a lit-up city on the horizon.
- **Weak spots.** Hits on glowing robot parts such as eyes, visors, sensors, and gun muzzles deal triple damage. The crosshair turns gold over a weak spot. A shot hits the visible sprite at the center of the screen, with a tolerance of 3 pixels (7 on touchscreens). A crate in front of a robot shields it.
- **Plasma shots.** A cyan ball leaves the muzzle and bursts on impact. The game locks in the aimed pixel as you fire, so you can turn toward the next robot while the shot travels. The cannon kicks up and settles without moving your aim. A hit knocks a drone back farther than a sentry. The guardian barely moves.
- **Jumping.** A jump lifts your view above crates so you can shoot over them. Landing kicks up dust and jolts the camera.
- **Shot feel.** Every shot kicks the view upward. Confetti and firecrackers hit hard and the zapper buzzes. The blaster and most special weapons eject a casing. Robots stagger back from hits, except the guardian. A red chevron at the screen edge points toward incoming damage. A slide briefly widens the field of view.
- **Cannon heat.** Each shot heats up the weapon. In the gold zone between 60% and 92% heat, shots deal double damage. At 100%, the cannon overheats and locks up for about 1.3 seconds. Its cells change from cyan to gold to red.
- **Sliding.** A quick burst of speed makes you briefly invulnerable. A near miss from an enemy shot during a slide earns 25 dodge points.
- **Robots.** Drones circle you and fire rapidly. The kamikaze rushes you and blows up 0.4 seconds after reaching you, hurting everything around it. The shield robot blocks any direct shot from the front (BLOQUÉ) and turns slowly. Circle around it to hit its glowing core, or use explosions and saws. A sentry stops, lights up its cannon, then fires a slow shot you can dodge. The chrome sentry on floor 2 absorbs hits (PING) unless you strike a glowing part. The guardian on floor 3 fires a fan of shots, calls in drones at half health, and speeds up when close to destruction.
- **Bosses.** A boss has its health bar at the top of the screen and never staggers. Each one has a pattern to learn.

| Floor | Boss | Attack | How to win |
| --- | --- | --- | --- |
| 1 · L’Atelier | The Foreman | Raises his hammer and slams the floor. A shockwave of sparks races along the ground. Below half health, he slams twice. | Jump over the wave. Aim for his headlamp and chest light. |
| 2 · La Cour | The Mortar | Lobs shells. A red ring marks each landing spot 1.2 seconds ahead. At half health, he drops two kamikazes. | Keep moving out of the rings. Hit the glowing muzzle and sight. |
| 3 · La Fonderie | The Smelter | Sweeps the room with a stream of molten metal, wider and denser when furious. | Take cover or slide through the stream. Hit the furnace window. |
| 5 · Le Toit | The Hornet | Flies high, circles you, and fires three-shot bursts. At half health, it calls a swarm of drones. | Look up to aim. Its eye and stinger are weak spots. |
| 6 · Le Cœur | The Guardian | Fires fans of shots and calls drones at half health. | Use cover and hit its sensors. |

- **Alarm.** On the server floor, picking up the keycard triggers an alarm. Drones emerge from vents at least three tiles away from you.
- **Special weapons.** Find them lying on floors, inside crates, or dropped by destroyed robots. Use them until the last round, then you go back to the blaster. They never heat up, fire even while the blaster is overheated, and deal half damage to chrome without needing a weak spot.

| Weapon | Ammo | Effect |
| --- | --- | --- |
| Confetti cannon | 14 | Nine pellets in a fan, each stopped by the first obstacle. Devastating up close. |
| Firecracker launcher | 8 | A lobbed bomb that bounces off the floor and walls, then explodes on contact with a robot, after five bounces, or after 2.4 seconds. It spares the player. |
| Zapper | 70 | A continuous discharge that chains from the target to up to three nearby robots. |
| Saw launcher | 10 | The saw flies six tiles, returns to you, and cuts everything it crosses on the way out and back (3 damage per pass). It ignores shields. |
| Freeze cannon | 16 | A beam that freezes the target for 2.5 seconds. It stops moving and firing and takes double damage. |

- **Loot.** Every destroyed robot drops gold bolts, from 3 for a drone to 24 for the guardian. They bounce, then fly to you when you come within three tiles. Each is worth 10 points, and the pitch rises as you chain them. Robots sometimes drop a special weapon.
- **Crates.** They protect whatever is behind them until they break after 8 hits. Then they release a weapon, health, or an overcharge, along with a few bolts.
- **Explosions.** A fireball of colored puffs, a shockwave on the ground, debris in the colors of what blew up, embers, smoke, shake, flash, and a brief slowdown, all scaled to the blast. Big ones mix in a real detonation from the sound bank.
- **Red barrels.** Chain reactions set off explosions 0.12 seconds apart. The blasts damage both you and the robots.
- **Scoring.** Destroy robots less than 2.8 seconds apart to build a score multiplier of up to ×8. A finishing shot to a weak spot earns 50% extra. Each floor awards one star for beating the target time, one for at least 55% accuracy, and one for taking at most 30 damage. Each star is worth 500 points. Each second under the target time earns another 10 points.
- **Defeat.** Retry the floor with the score you had when you entered it. The browser saves your high score under `raidRecord` when you finish a floor, lose, or return to the menu.

## Source files

| File | Role |
| --- | --- |
| [raid.html](../raid.html) | Template for the title screen, HUD, touch controls, pause menu, and results screen. |
| [raid.js](../raid.js) | Game engine covering textures, floors (`LEVELS`), raycasting, sprites, AI, weapons, sound, and input. |
| [robots.js](../robots.js) | Voxel models (`drone`, `walker`, `kamikaze`, `shield`, bosses `foreman`, `mortar`, `smelter`, `hornet`, and `guardian`, pickups, bolt, crate, barrel, blaster, and special weapons held and on the ground), sprite cache, and menu cover art. |

### Sound

WebAudio synthesizes everything, and audio starts only after a player gesture. The music is a chiptune sequencer at 132 BPM in A minor (`sequence()`). Exploration plays a pumping bass, arpeggio, and hi-hat. As soon as a robot hunts you, the kick, clap, and melody come in on the next bar. Each weapon, pickup, and enemy has its own sound effect.

### Rendering

`render()` casts one ray per column of a low-resolution buffer, roughly 480 × 270 in landscape, then projects the floor and ceiling pixel by pixel. Doors slide along the center of their tile. Fog thickens in steps (`BAND`), much like Ply2D lighting. Glowing pixels shine through almost unchanged. Each floor has its own fog color and neon accent in `MOODS`. A floor marked `sky` draws its upper half from a sunset panorama computed once by `buildSky()`, indexed by ray direction and angular height above the horizon, so it stays fixed as you jump or look up. The game regenerates textures when the floor loads.

`drawSprites()` sorts robots, pickups, projectiles, and debris from farthest to nearest. For each robot, it calls `Robots.sprite(type, angle, image)` with the actual viewing angle relative to the player. It draws the sprite column by column, using `zbuf` to hide parts behind walls. The same pass records which sprite is under the crosshair and whether that pixel glows. This lets the game detect hits down to the pixel.

`Robots.sprite()` rounds the angle to one of 16 directions and caches up to 420 images. `prewarm()` generates them at the start of the floor to prevent stutters. On a finishing hit, `spread` briefly separates the voxel slices. Then `shatter()` samples the visible sprite to pick the color and height of each piece of armor. The pieces carry the last hit’s momentum and bounce off the floor and walls.

### Add or edit a floor

A map is a list of equal-length strings enclosed by walls.

| Symbol | Meaning |
| --- | --- |
| `#` `=` `%` `&` `@` `\|` | Panel, neon, screen, pipe, hazard, and elevator walls |
| `C` `Q` `B` | Outdoor walls: red container, teal container, brick warehouse |
| `,` | Grass on outdoor asphalt (walkable) |
| `D` `K` | Regular door, keycard door. Always place each between two walls. |
| `E` | Elevator floor marking the exit |
| `P` | Starting position facing the first open tile in order of east, south, west, then north |
| `d` `w` `m` | Drone, sentry, chrome sentry |
| `F` `T` `S` `H` `G` | Bosses: foreman, mortar, smelter, hornet, guardian. A boss floor has no `c`: the boss carries the keycard. |
| `k` `u` | Kamikaze, shield robot |
| `h` `c` `s` | Health, keycard, overcharge |
| `b` `x` `v` | Explosive barrel, breakable crate, alarm vent |
| `f` `r` `z` `o` `g` | Confetti cannon, firecracker launcher, zapper, saw launcher, freeze cannon |

`python3 tests/check.py` checks that walls enclose each floor and flank each door. It also checks that you can reach the keycard without passing through `K`, that the elevator is only accessible through `K`, and that every robot, pickup, and obstacle is reachable.

### Edit a robot

The model builders in [robots.js](../robots.js) fill a voxel volume with `fillBox`, `fillSphere`, and `fillCylinder`. The front faces −Y, up is +Z, and the pivot sits at ground level. Passing `true` as the last argument makes a voxel glow and marks it as a weak spot. A wall is 50 voxels tall. After editing a robot, rebuild and check its front, side, and rear views in the game.

## Verification

```sh
python3 build.py
python3 tests/check.py
npm test
```

`tests/arcade.cjs` launches Robo Raid from the menu, jumps, moves forward, fires, slides, pauses, resumes, and returns to the arcade while checking for console errors. `tests/raid.cjs` then plays test floors and judges only what the player sees: the floor plan and portrait, kills and bolt pickup, a crate that shields then breaks, each special weapon, the kamikaze, the shield robot, barrel chains, heat, six-floor progression with the dusk sky only in the yard and the night sky only on the roof, high score, defeat, jumping, vertical aim with the mouse and gamepad, a simulated gamepad, four-finger touch with the SAUT button, and aim assist. Boss tests check that the foreman's shockwave hits a grounded player but not one who jumps in time, that a destroyed boss drops the keycard, that the mortar and smelter hurt a player who stands still, and that the hornet flies above a level shot while gamepad aim assist raises the crosshair to it. The jump and aim tests compare the frames actually drawn on screen. To check game feel, play at least one floor with a keyboard and mouse, then again on a touchscreen in landscape.
