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
- **Shot feel.** Every shot kicks the view upward and jolts the weapon back, harder for heavy weapons. Confetti and firecrackers hit hard and the zapper buzzes. The blaster and most special weapons eject a casing. Robots stagger back from hits, except the guardian. A red chevron at the screen edge points toward incoming damage. A slide briefly widens the field of view.
- **Cannon heat.** Each shot heats up the weapon. In the gold zone between 60% and 92% heat, shots deal double damage. At 100%, the cannon overheats and locks up for about 1.3 seconds. Its cells change from cyan to gold to red.
- **Sliding.** A quick burst of speed makes you briefly invulnerable. A near miss from an enemy shot during a slide earns 25 dodge points and a short slow-motion. A slide in mid-air (an air dash) keeps you aloft for a moment. Sliding into a robot knocks it away and stuns it for 1.2 seconds (2 damage, stars over its head). Bosses are too heavy to ram.
- **Slow motion.** Time slows for 1.5 seconds on the 4th and 7th robots destroyed in a row, for 1.2 seconds on the last robot of a floor and after a horde, and for 1.6 seconds when a boss falls. Black cinema bars and a warm tint mark the moment.
- **Combos.** The kill streak climbs through named tiers: DOUBLÉ, TRIPLÉ, CARNAGE, DÉCHAÎNÉ, then LÉGENDAIRE from seven in a row.
- **Robots, second wave.** The jumper crouches on its spring for half a second, leaps at you in an arc, and its landing sends out a small shockwave you can jump over. The turret is bolted to the floor and sweeps the room with a red laser for 3 seconds, then blinks while it recharges. The laser skims the floor, so a jump clears it. Fleas are tiny pink bugs that arrive in swarms, bite, and bounce back. A single hit destroys one.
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
- **Special weapons.** Find them lying on floors, inside crates, or dropped by destroyed robots. Only one weapon dropped by a robot lies on the floor at a time: until you pick it up, other robots drop none. Bosses always drop theirs. Use them until the last round, then you go back to the blaster. They never heat up, fire even while the blaster is overheated, and deal half damage to chrome without needing a weak spot.

| Weapon | Ammo | Effect |
| --- | --- | --- |
| Confetti cannon | 14 | Nine pellets in a fan, each stopped by the first obstacle. Devastating up close. |
| Firecracker launcher | 8 | A lobbed bomb that bounces off the floor and walls, then explodes on contact with a robot, after five bounces, or after 2.4 seconds. It spares the player. |
| Zapper | 70 | A continuous discharge that chains from the target to up to three nearby robots. |
| Saw launcher | 10 | The saw flies six tiles, returns to you, and cuts everything it crosses on the way out and back (3 damage per pass). It ignores shields. |
| Freeze cannon | 16 | A beam that freezes the target for 2.5 seconds. It stops moving and firing and takes double damage. |
| Disco ball | 4 | Thrown four tiles ahead, it hangs in the air and spins for 4 seconds. Its beams dazzle every robot in sight within 4.5 tiles: they dance on the spot without firing and lose 1 health every half second. Bosses don't dance but still take the damage. |
| Bubble gun | 12 | A slow bubble traps the first robot it touches. The robot floats up, helpless, then crashes down when the bubble pops (6 damage). A boss just pops it and takes 3 damage. |
| Ricochet laser | 24 | An instant beam that bounces off walls three times and passes through every robot on its path (2 damage each). A shield robot's front sends it back. |
| Black hole launcher | 3 | Reward for beating a horde or found in treasure, never at random. The sphere flies five tiles, then opens for 2.5 seconds, pulling in robots and bolts and gnawing at whatever reaches its center (1 damage every half second), before imploding (14 damage). It never hurts you. |
| Pie launcher | 10 | A cream pie lobbed in an arc. The robot it hits takes 2 damage and is blinded for 4 seconds (1.2 for a boss): it staggers around and can't fire. |
| Bowling ball | 5 | Rolls straight under flying robots, bowls over and hurts everything in its path (6 damage), bounces off one wall and stops at the next. Three robots in one roll: STRIKE! (+500). |
| Popcorn | 60 | A spray of kernels that hop along, then pop like tiny firecrackers (1 damage around them). |
| Fireworks | 8 | A whistling rocket that bursts into a shower of color (7 damage at the center, enough to destroy a sentry on a direct hit) and throws six sparks that each pop a little farther (2 damage). |
| Duck mines | 6 | Drops a rubber duck that waddles forward, turns at walls, and quacks. A robot within 1.3 tiles sets it off (8 damage). Three at most: a fourth one detonates the oldest. |
| Tornado | 4 | A twister crawls forward for 3 seconds, sucks in nearby robots and spins them (1 damage every half second), then flings them away (3 damage). Bosses are too heavy. |
| Shrink ray | 5 | Shrinks the robot to a third of its size for 6 seconds. Walk over it to squash it (ÉCRASÉ!). Bosses and mini-bosses don't shrink and take 3 damage. |
| Gravity gun | 6 | Opens an antigravity well where it hits. Every robot within 2 tiles floats up for 1.6 seconds, then slams down (8 damage). Bosses take 2. |
| Sonic cannon | 10 | A 60° cone of sound, 4 tiles deep, blasts robots back (3 damage), stuns them, and destroys enemy shots it crosses. |
| Glue gun | 14 | A sticky blob that glues the robot for 5 seconds: it crawls and fires half as often. A miss leaves a puddle that glues anything walking through it. |
| Hacking darts | 5 | The robot switches sides for 8 seconds: it hunts the nearest enemy robot and zaps it (2 damage every 0.8 seconds), then overheats and blows up without hurting you, even if it was a kamikaze. Your blaster, the special weapons and explosions all leave it alone in the meantime. Bosses resist (3 damage). |
| Giant wrench | 20 | A melee swing (1.4 tiles) that stuns and bowls robots over (5 damage, BONK!). It wears out after 20 swings. |
| Flamethrower | 120 | A continuous jet of flame, 3 tiles long. Robots it touches burn for 2 seconds (1 damage every half second), and the jet keeps them burning. |
| Laser boomerang | 6 | Homes in on the nearest robot ahead, cuts through it, then curves back to you and cuts again on the way back (3 damage per pass). |
| Meteor shower | 4 | A red circle marks the spot you aim at (up to 8 tiles). Five meteors crash into it over 1.2 seconds (4 damage each, never hurting you). |
| Bolt cannon | 40 | A stream of golden bolts that ricochet twice off walls (2 damage). Robots they destroy drop two extra bolts. |
| Crusher magnet | 4 | An electromagnet lands 3 tiles ahead and pulls in every robot within 5 tiles for 1.5 seconds. When it cuts out, robots crushed together take 3 damage plus 4 for each neighbor (BROYÉS ×3). |
| Cluster bombs | 5 | Lobbed like a firecracker, it splits into five small bombs that bounce and blow up a little farther away. |
| Water balloons | 12 | Bursts in a 1.5-tile splash. Wet robots short-circuit for 1 second, and any electric hit (zapper, laser boomerang, hacked robot) deals them double damage. Each shot also sends one arc to every other wet robot in sight within 4 tiles. |
| Suction-cup crossbow | 8 | The cup sticks to a robot or a wall, blinks for 1.2 seconds, then explodes (7 damage). |

- **Power-ups.** Found on floors, in crates, and sometimes dropped by robots. The HUD lists the active ones with their remaining time.

| Power-up | Effect |
| --- | --- |
| Bubble shield | Absorbs three hits entirely. A pale blue ring circles the view. |
| Triple shot | For 10 seconds, the blaster fires two extra bolts, 10° to each side. |
| Turbo | For 8 seconds, you run 65% faster and slide twice as often. Speed lines streak across the screen. |
| Hourglass | For 5 seconds, robots, their shots, shockwaves, and shells slow to a third of their speed. You, your shots, and your aim keep full speed. |
| Magnet | For 6 seconds, every bolt within 14 tiles flies to you. |
| Coin rain | For 10 seconds, kills and bolts are worth double. |

- **Secrets and treasure.** Every floor hides a cracked wall with glowing gold seams. Any explosion nearby (barrel, firecracker, rocket, mine, meteor) brings it down (+150) and reveals a hidden room with a treasure chest. Shoot the chest open (6 hits): it releases a rare weapon (the black hole launcher one time in four), two power-ups, and a shower of bolts (+300).
- **Mini-bosses.** Each floor has one, a giant golden version of a familiar robot, with its health bar at the top of the screen and treasure as the reward. The armored sentry (W) fires faster, harder gold shots. The jumper colossus (J) lands with a wider, stronger shockwave. The flea mother (N) keeps her distance and lays two fleas every 3 seconds, up to eight. The giant shield (U) is a shield robot on a bigger scale. A slide can't knock them over and the shrink ray can't shrink them. When a mini-boss and the floor's boss are both awake, the health bar follows the boss and returns to the mini-boss once the boss falls.
- **Hordes.** Stepping on a red-striped alert plate starts a horde: three waves, stronger on each floor, pour out of the vents (or appear 4 to 9 tiles away when the room has none). A counter announces each wave. Beat the last one to win the black hole launcher and a shower of bolts.
- **Floor tiles.** A mint jump pad launches you forward and over obstacles, so you can fire from above or clear acid. Conveyor belts carry you east or west while you stand on them. Glowing green acid burns 6 health every 0.4 seconds when you walk in it. Jump over it or launch yourself across.

- **Loot.** Every destroyed robot drops gold bolts, from 3 for a drone to 24 for the guardian. They bounce, then fly to you when you come within three tiles. Each is worth 10 points, and the pitch rises as you chain them. Robots sometimes drop a special weapon.
- **Crates.** They protect whatever is behind them until they break after 8 hits. Then they release a weapon, health, or an overcharge, along with a few bolts.
- **Explosions.** A fireball of colored puffs, a shockwave on the ground, debris in the colors of what blew up, embers, smoke, shake, flash, and a brief slowdown, all scaled to the blast. Big ones mix in a real detonation from the sound bank.
- **Red barrels.** Chain reactions set off explosions 0.12 seconds apart. The blasts damage both you and the robots.
- **Scoring.** Destroy robots less than 2.8 seconds apart to build a score multiplier of up to ×8. A finishing shot to a weak spot earns 50% extra. Each floor awards one star for beating the target time, one for at least 55% accuracy, and one for taking at most 30 damage. Each star is worth 500 points. Each second under the target time earns another 10 points.
- **Defeat.** Retry the floor with the score you had when you entered it. The browser saves your high score under `raidRecord` when you finish a floor, lose, or return to the menu.
- **Floor records and achievements.** The browser also keeps your best time on each floor under `raidEtages`. The end-of-floor screen shows it, or announces a new floor record. Nine achievements unlock once each and stay saved under `raidSucces`: Strike, Broyeur (three robots crushed by one magnet), Écraseur (a shrunken robot squashed), Horde vaincue, Chasseur de trésor (a chest opened), Passage secret, Mini-boss abattu, Boss abattu, and Combo légendaire (seven kills in a row). A line under the announcement marks each unlock, and the end-of-floor screen counts them.
- **Weapon tips.** Picking up a new weapon shows a one-line description of its effect under its name for 2.6 seconds.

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
| `i` `e` `y` `*` | Disco ball, bubble gun, ricochet laser, black hole launcher |
| `j` `t` `q` | Jumper, turret, flea |
| `p` `3` `n` `l` `a` `$` | Power-ups: bubble shield, triple shot, turbo, hourglass, magnet, coin rain |
| `^` `>` `<` `~` | Jump pad, conveyor belt moving east, conveyor belt moving west, acid (all walkable) |
| `!` | Horde alert plate (walkable) |
| `X` | Cracked wall: an explosion opens it. Frame it with walls like a door. |
| `?` | Treasure chest |
| `W` `J` `N` `U` | Mini-bosses: armored sentry, jumper colossus, flea mother, giant shield |
| `1` `2` `4` `5` `6` | Pie launcher, bowling ball, popcorn, fireworks, duck mines |
| `7` `8` `9` `0` `A` | Tornado, shrink ray, gravity gun, sonic cannon, glue gun |
| `I` `M` `L` `O` `R` | Hacking darts, giant wrench, flamethrower, laser boomerang, meteor shower |
| `V` `Y` `Z` `+` `-` | Bolt cannon, crusher magnet, cluster bombs, water balloons, suction-cup crossbow |

`python3 tests/check.py` checks that walls enclose each floor and flank each door. It also checks that you can reach the keycard without passing through `K`, that the elevator is only accessible through `K`, and that every robot, pickup, and obstacle is reachable.

### Edit a robot

The model builders in [robots.js](../robots.js) fill a voxel volume with `fillBox`, `fillSphere`, and `fillCylinder`. The front faces −Y, up is +Z, and the pivot sits at ground level. Passing `true` as the last argument makes a voxel glow and marks it as a weak spot. A wall is 50 voxels tall. After editing a robot, rebuild and check its front, side, and rear views in the game.

## Verification

```sh
python3 build.py
python3 tests/check.py
npm test
```

`tests/arcade.cjs` launches Robo Raid from the menu, jumps, moves forward, fires, slides, pauses, resumes, and returns to the arcade while checking for console errors. `tests/raid.cjs` then plays test floors and judges only what the player sees: the floor plan and portrait, kills and bolt pickup, a crate that shields then breaks, each special weapon, the kamikaze, the shield robot, barrel chains, heat, six-floor progression with the dusk sky only in the yard and the night sky only on the roof, high score, defeat, jumping, vertical aim with the mouse and gamepad, a simulated gamepad, four-finger touch with the SAUT button, and aim assist. Boss tests check that the foreman's shockwave hits a grounded player but not one who jumps in time, that a destroyed boss drops the keycard, that the mortar and smelter hurt a player who stands still, and that the hornet flies above a level shot while gamepad aim assist raises the crosshair to it. The second-wave tests check the cinema bars after the last kill, that ramming a drone with a slide destroys it, that acid burns, that the bubble shield absorbs the burn and loses a charge, that a jump pad carries you over acid, that a belt carries a still player into acid while the same spot without a belt doesn't, that the triple shot destroys two turrets a straight shot misses, that one bubble destroys a sentry, that the ricochet laser drops two sentries in a row at the same moment, that a jumper hurts a player who stands still, that one black hole clears three sentries, that a horde goes through its three waves and drops the black hole launcher, that a barrel blast opens a cracked wall and the chest behind it gives treasure, that the armored sentry shows its bar and drops treasure, and that the flea mother lays fleas. Each of the twenty new weapons has a scenario that checks its effect as the player sees it: a blinded sentry holds its fire, three sentries in a row announce STRIKE!, a shrunken robot is squashed underfoot, a glued kamikaze never arrives, a hacked sentry destroys its partner, two wet sentries fall to two zapper bursts, and so on. The jump and aim tests compare the frames actually drawn on screen.

On macOS, Chrome recenters the real mouse cursor whenever the game captures the pointer, even in a headless test run. Set `CHROME_PATH` to Playwright's headless shell (`chrome-headless-shell`) to keep the cursor free while you work. That browser cannot capture the pointer, so the mouse vertical aim test only passes in Chrome. Run the full suite in Chrome before you merge.

To check game feel, play at least one floor with a keyboard and mouse, then again on a touchscreen in landscape.
