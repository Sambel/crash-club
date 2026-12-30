# Pixel Club

Pixel Club is an offline arcade and a starting point for making new games. Ten pixel art games share one HTML file. Launch a car into rush-hour traffic, skim a tropical lagoon in a biplane, or race toy cars around a coffee cup. Play in your browser or take the entire arcade offline.

**[Play Pixel Club](https://sambel.github.io/crash-club/) · [Download ZIP](https://github.com/Sambel/crash-club/archive/refs/heads/main.zip) · [Developer guide](docs/DEVELOPPEMENT.md) · [Art direction](docs/DIRECTION-ARTISTIQUE.md) · [Sprites and Ply2D](vendor/ply2d/README.md)**

<a id="les-six-jeux-en-images"></a>

## Game gallery

Click a title to play. The games are in French. The [English controls guide](#games-and-controls) covers all ten.

| [Crash Club](https://sambel.github.io/crash-club/#highway) | [Sky Bandits](https://sambel.github.io/crash-club/#sky) |
| :---: | :---: |
| ![An SSS-rank highway pileup sets off a chain of explosions](docs/images/crash-autoroute.jpg) | ![A red biplane leaves a wake between two islands in a lagoon](docs/images/sky-lagon.png) |
| **[HEAT](https://sambel.github.io/crash-club/#heat)** | **[Super Strike](https://sambel.github.io/crash-club/#foot)** |
| ![A drone protects the getaway van on a neon-lit street](docs/images/heat-drone.jpg) | ![Two players contest the ball near the penalty area in a packed stadium](docs/images/super-strike.png) |
| **[Salon GP](https://sambel.github.io/crash-club/#salon)** | **[Pocket GP](https://sambel.github.io/crash-club/#pocket)** |
| ![A toy car knocks a rival off course on a tight bend](docs/images/salon-gp.png) | ![Miniature cars enter an orange loop next to a giant gamepad](docs/images/pocket-gp.png) |
| **[Robo Raid](https://sambel.github.io/crash-club/#raid)** | **[Monster Truck](https://sambel.github.io/crash-club/#monster)** |
| ![A first-person view of the neon robot factory in Robo Raid](docs/images/robo-raid.png) | ![A lime monster truck lands a wall loop in front of the crowd](docs/images/monster-truck.png) |
| **[Splash World](https://sambel.github.io/crash-club/#slide)** | **[Sea Bandits](https://sambel.github.io/crash-club/#sea)** |
| ![The duck float enters a seaside house](docs/images/splash-world.png) | ![A red speedboat fires at pirates among the islands of Lagon Corail](docs/images/sea-bandits.png) |

## Quick start

Download and extract the ZIP, or clone the repository. Open **index.html** in a modern browser. Use the left and right arrows to browse the games and press Enter to play. You can copy that one file to another computer and play offline.

To change a game, edit its source files, rebuild from the repository root with Python 3, then reload the browser tab.

```sh
git clone https://github.com/Sambel/crash-club.git
cd crash-club
python3 build.py
```

On Windows, run `py -3 build.py`. The build uses only the Python standard library. It also creates `Pixel-Club.html`, a portable copy of `index.html`. Neither the game nor the build requires npm, a server, or an API key.

**Menu sounds.** Use the speaker at the top of the arcade to switch interface sounds on or off across games. Try the arrows in the library, then change a vehicle, paint and map in Crash Club. [Cuelume](vendor/cuelume/README.md) synthesizes the feedback locally. Game music and action effects have their own controls.

**Try a first edit.** Find `const thrust` in [glide.js](glide.js) and change the boost speed from 155 to 175. Rebuild, open Sky Bandits, choose **Vol libre** (Free Flight), and hold Space. For a visual change, try [repainting the biplane](vendor/ply2d/README.md#repaint-the-biplane).

## Games and controls

In the games, **Espace** means Space, **Maj** means Shift, and **Échap** means Escape.

| Game | How to play | Key files |
| --- | --- | --- |
| [Sea Bandits](https://sambel.github.io/crash-club/#sea) | Steer with ← → or Q/D, change speed with ↑ ↓ or Z/S, or hold a finger on the water to set your course. Press Space or tap TURBO to ram a pirate. Cannons fire automatically. Collect crates and pick an upgrade with 1–3 or a tap. P or Escape pauses. | [sea.js](sea.js), [sea-physics.js](sea-physics.js), [sea-fleet.js](sea-fleet.js), [sea-water.js](sea-water.js), [sea-sound.js](sea-sound.js) |
| [Splash World](https://sambel.github.io/crash-club/#slide) | Ride through eight countries and sixteen houses. Steer with ← → or the touch arrows. Throw cola cans with Space or COLA. Press B or hold BOMBE to throw water balloons that pop beach balls and collect nearby stars. Hit boost pads and aim for the middle of the pool. The first house opens automatically. Walk with the arrows or tap the floor, collect three cola cans and leave through the upper door. Press E to explore the next house. Escape pauses. | [slide.js](slide.js), [slide-decor.js](slide-decor.js), [slide-house.js](slide-house.js), [slide-room.js](slide-room.js), [slide-rider.js](slide-rider.js), [slide-sound.js](slide-sound.js) |
| [Sky Bandits](https://sambel.github.io/crash-club/#sky) | Fly with the arrows. Hold Space to boost and press R to roll. Shift glides in Free Flight or fires in Mission. In Free Flight, press E to land on water and E near a buoy to explore on foot. On the title screen, C switches Free Flight to the engineless hang glider, which climbs in thermals and lands on beaches. | [sky.js](sky.js), [glide.js](glide.js), [shore.js](shore.js), [cumulus.js](cumulus.js), [aircraft.js](aircraft.js) |
| [Super Strike](https://sambel.github.io/crash-club/#foot) | Six-a-side football. Move with the arrows and sprint with Shift. X passes or switches players, V lobs, and C charges a shot or tackles. | [foot.js](foot.js), [foot.html](foot.html) |
| [HEAT](https://sambel.github.io/crash-club/#heat) | Place reinforcements on the + markers, start the wave, and protect the convoy until it reaches the bridge. Press D to call the drone, then aim at the sniper. | [heat.js](heat.js), [crew.js](crew.js), [heat-radio.js](heat-radio.js) |
| [Crash Club](https://sambel.github.io/crash-club/#miami) | Pick a vehicle with ← →, change its paint with C and cycle maps with M. Press Space to launch and again to detonate. Hold ↑ to accelerate or ↓ to brake. In flight, ↑ extends the jump, ↓ shortens it and ← → move the target sideways. In the air, use J/L for yaw, I/K for pitch, and U/O for roll. | [physics.js](physics.js), [city.js](city.js), [play.js](play.js) |
| [Salon GP](https://sambel.github.io/crash-club/#salon) | Hold ↑ to accelerate, use ↓ while turning to drift, and press Space to bump a rival. Stay on screen to survive. | [salon.js](salon.js), [play.js](play.js) |
| [Pocket GP](https://sambel.github.io/crash-club/#pocket) | Race for three laps. Drive with the arrows, drift with Space, and press Shift for an emergency boost when prompted. | [pocket.js](pocket.js), [pocket.html](pocket.html) |
| [Monster Truck](https://sambel.github.io/crash-club/#monster) | Hold ↑ for gas, ↓ to brake or reverse, ← → to steer and Space for turbo. Hit a mound and use ← → for a barrel roll, ↑ or Space for a front flip, ↓ for a backflip. Approach a chevron wall at speed for a loop. P or Escape pauses. | [monster.js](monster.js), [monster.html](monster.html), [cars.js](cars.js) |
| [Robo Raid](https://sambel.github.io/crash-club/#raid) | Move with WASD (ZQSD on AZERTY), aim with the mouse, hold left click or F to fire, press Space to jump, and slide with Shift. Press M or tap the minimap to pause and see your objective. Aim for glowing weak spots and keep the heat gauge in the gold zone. | [raid.js](raid.js), [raid.html](raid.html), [robots.js](robots.js) |

**Crash Club maps** · [Tokyo](https://sambel.github.io/crash-club/#tokyo) · [Times Square](https://sambel.github.io/crash-club/#times) · [Ocean Drive](https://sambel.github.io/crash-club/#miami) · [Highway](https://sambel.github.io/crash-club/#highway) · [Port Azur](https://sambel.github.io/crash-club/#docks) · [Mars](https://sambel.github.io/crash-club/#mars) · [Nova](https://sambel.github.io/crash-club/#nova)

Use **1–7** or the arrow buttons to choose a model. Rallye 4 has quick steering and grippy tires. V8 Fury breaks into a drift early. MX 250 stays in the air longest, while the Chopper takes wider, steadier turns. Each vehicle has three finishes. Tap the small arrows at the bottom of a vehicle card to select it and cycle its paint in either direction. Press **C** to change the selected vehicle’s paint. Your choice is saved locally per model and carries over between all seven maps. Paint, wheels and accessories are cosmetic. The camera pulls back with speed and looks farther up the road before the ramp.

The car accelerates automatically when you release both pedals. On touchscreens, **GAZ** and **FREIN** switch to **LOIN** and **COURT** in flight. To dodge a police charge, move out of the red strip when the siren sounds and stay clear until the cruiser passes. Each successful dodge earns $15,000.

Choose a circuit below the vehicle cards. **Port Azur** has two moving ferries with trucks on deck. **Mars** gives you a longer flight over three rings of traffic. Aim for the middle of **Nova** to catch two streams crossing on a figure eight.

On **Highway**, watch for openings between the moving groups of cars. Use ← → to move across the bridge and ↑ ↓ to aim farther or closer. Release to keep your target. A gold marker predicts a vehicle under you. In **New York**, choose between the oncoming taxis on Seventh Avenue and the diagonal flow along Broadway. The red steps mark the plaza between them. Heavy impacts can start a fire, while lighter hits crumple metal.

### Your first run in Sea Bandits

Choose **Jouer** and steer towards a floating crate. A gold arrow points to nearby crates just off screen. When a cannonball whistles overhead, steer the centre of your boat outside the red circle. Save the turbo for ramming a pirate. Survive for 90 seconds, then sink the flagship **Le Brûle-Mer**. Choose **Balade libre** to explore the islands without enemies.

Press **N** to toggle the music, **M** to mute the game and **F** for full screen. Pause to adjust the music and effects separately. Choose **Menu** and then **‹ Arcade** to return to the library.

### First run in Monster Truck

Hold ↑ from the starting line. The middle mound launches the truck into a front flip. Keep driving straight at the wall to chain a loop. Hit it diagonally to carry your speed along the wall in a banked jump. Steering into the ramp keeps your line. Release and tap a direction in flight to start a trick. Land tricks less than 4.4 seconds apart to build the multiplier up to ×8. The local record survives a reload. On a touchscreen, use the arrows and tap **FLIP** in the air.

### Your first stop in Sky Bandits

Choose **Vol libre**. Each departure generates a new archipelago. The diamond chart records your discoveries for this flight. Look for little harbours, lighthouses and whales. Hold ↑ or push the stick up for about 13 seconds to fly through the clouds and watch the wings fold into a rocket. Hold ↓ to return at your own pace. The plane unfolds automatically.

Press **E** (Y on a gamepad, **REDESCENDRE** or **AMERRIR** on touch) to descend all the way to the water. Press again to cancel the approach. Use ↑ to taxi, ↓ to slow down, and ← → to turn. A red buoy marks a nearby island. Press **E** again or tap **ACCOSTER** to go ashore.

In Free Flight, press **C** on the keyboard, **RB** on a gamepad or the red **COLA** button to toss a can into the sea. Hold to keep throwing. Try it below the clouds, on the water, on foot or on the giant slide.

Choose **PLAGE** for a quick visit to a cliff island. Walk to the arrows by the ladder or press T or **TOBOGGAN GÉANT** to ride the circuit linking the cliffs. At each pool, choose the mint path on the left or the yellow path on the right with ← →, the stick or the on-screen arrows. The numbers show the distance to the next cliff. The underlined path starts automatically after 3.5 seconds. Hold Space or RT to accelerate. Tap **SORTIR** or press **E** or **Y** at any time to step off on the nearest cliff island. Pick up the mallet near the jetty and press R, B on a gamepad or **TAPER** when a shark approaches. Walk with the arrows or stick and hold Space, RT, or **COURIR** to run. The three shells on each beach play a melody. Take your time. When the jetty is out of view, follow the little plane at the edge of the screen. Return to the jetty and press **E** or tap **EMBARQUER**. Hold Space, RT, or **DÉCOLLER** to take off.

### Free Flight by hang glider

On the title screen, press **C** (left or right on the gamepad's D-pad) or tap **APPAREIL** to switch between **HYDRAVION** and **DELTAPLANE**. The browser remembers your choice. Mission always flies the biplane.

The hang glider has no engine, so there is no turbo and no barrel roll. It sinks slowly over open water. Look for pale spirals carrying golden leaves up from the islands and sandbanks. Fly straight for about ten seconds to reach a warm shoal in the channel. Circle with the frigatebirds to gain height, even after a dive to sea level. The HUD shows **ASCENDANCE** and a soft variometer beeps as the air lifts you. The cloud base caps the climb. Hold ↑ to pull up and trade speed for height. Hold ↓ to dive and pick the speed back up.

Near an island, press **E** (Y, or **SE POSER** on touch). The glider spirals down outside the reef, then turns in and lands on the beach. Press again to cancel. On the beach, the wing waits on the sand beside the jetty. Press **E** next to it to launch facing the sea.

Both craft share the sea life. Look ahead for pods of dolphins crossing the channel. Each group follows its own route between the reefs. Watch the flukes dip and the foam spread where each dolphin lands. Sea turtles graze the sandbanks and reef edges. Every boat draws its own type, colours, crew, gear, route and speed: sailboats, outrigger canoes, skiffs at anchor with a fisherman, and small fishing boats trailing their nets. About half of the possible spots have a boat, so they stay rare.

## Make a game in the same style

Crash Club aims for a Hollywood stunt. Sky Bandits captures the freedom of flying inches above the waves. Both draw on the miniature silhouettes of [Sprite Stacking](https://sprite-stacking.dev/). Each uses camera movement, sound, and the way the world reacts to give players a different feeling.

Start with the [reusable game patterns](docs/GAME-PATTERNS.md) for an example of each mechanic, shared menu sounds, and the complete cartridge checklist.

1. Explore the [art direction guide](docs/DIRECTION-ARTISTIQUE.md) for palettes, effects, and the code behind them.
2. Browse the [original prompts and reusable briefs](docs/PROMPTS.md), including [a first-person shooter concept](docs/PROMPTS.md#a-first-person-shooter).
3. If you use a coding assistant, start at the repository root with [CLAUDE.md](CLAUDE.md) or [AGENTS.md](AGENTS.md).

## Contribute

[Fork the repository](https://github.com/Sambel/crash-club/fork), clone your fork, and work on a branch. If you already cloned the original repository, the [contribution guide](docs/DEVELOPPEMENT.md#share-your-changes) explains how to push your work to a fork.

- [Architecture, tests, audio, and deployment](docs/DEVELOPPEMENT.md)
- [Ply2D on GitHub](https://github.com/danielwh2/ply2d) · [Bundled version and examples](vendor/ply2d/README.md)
- [Robo Raid controls, maps, and rendering](docs/ROBO-RAID.md)
- [Changelog](CHANGELOG.md)
- [Credits and asset licenses](CREDITS.md)
