# Changelog

Notable changes to Pixel Club. The game guide for Robo Raid is [docs/ROBO-RAID.md](docs/ROBO-RAID.md).

## Unreleased — Gardiens de la Lanterne

### Added

- **A tenth cartridge, Gardiens de la Lanterne** (`#lanterne`). It is a top-down survival game set in a heroic-fantasy village at night. See the [game guide](docs/LANTERNE.md).
  - The guardian is a warrior whose skills strike on their own: sword, whirling axes, throwing knives, war cry, seismic hammer, spiked shield, javelin and fire flask. Seven passives complete the set.
  - Shadows drop experience gems. Each level offers three cards, with at least one skill while one can still be learned or improved.
  - The night brings ombrelins, zigzagging bats, tough ghouls and charging boars. Elites drop chests, and rings of shadows close in. At 6:00 the Shadow King summons his minions and slams the ground. Defeating him brings dawn.
  - The night is dark except around the guardian, the lantern and the flames. Hits show damage numbers, particles and screen shake, and each sound is short and rate-limited.
  - Keyboard (WASD, ZQSD, arrows), a touch stick that appears under the finger, and gamepad. Records are saved in `lanternRecord`.
  - `tests/lantern.cjs` tests the simulation without a browser. `tests/arcade.cjs` now opens ten games.

## Unreleased — Robo Raid loot and recoil

### Changed

- **One dropped weapon at a time.** A destroyed robot drops a special weapon only when no other weapon dropped by a robot is waiting on the floor. Hordes no longer bury the floor in weapons. Bosses, crates, chests and mini-bosses keep their loot.
- **Stronger recoil.** Every shot kicks the view and the weapon 35% harder, so heavy weapons hit harder.

### Tests

- `tests/raid.cjs` checks that three robots destroyed in a row leave a single weapon.
- The weapon tests in `tests/raid.cjs` now walk until the weapon is in hand, for at least 330 ms. With a fixed walk, a slow first frame left the player short of the weapon, and the shot came from the blaster.

## 2026-12-19 — Sky Bandits Free Flight

### Added

- **Craft choice in Sky Bandits Free Flight.** The title screen has an **APPAREIL** button. Press C, use the D-pad, or tap it to switch between **HYDRAVION** and **DELTAPLANE**. The choice is saved in `skyCraft`. Mission still flies the biplane.
- **Hang glider.**
  - A voxel model with a striped delta sail, king post, control bar and a pilot in a prone harness.
  - No engine, no turbo and no barrel roll. It sinks slowly, ↑ trades speed for height and ↓ dives to pick up speed.
  - Pale ribbons and golden leaves trace rising air above islands and sandbanks. A warm shoal in the first channel helps the glider recover from low flight. The HUD shows **ASCENDANCE**, and a soft variometer beeps faster in stronger lift.
  - **SE POSER** near an island starts a spiral approach that lands on the beach, and the same button cancels it. The wing waits on the sand beside the jetty, and **EMBARQUER** launches facing the sea.
  - The wind replaces the engine sound.
- **Sea life for both craft.**
  - Groups of two to four voxel dolphins swim their own routes, with moving flukes, staggered leaps and ripples at the waterline.
  - Sea turtles graze the sandbanks and reef edges and surface to breathe.
  - Frigatebirds circle above the thermals. They are drawn above or below the craft depending on their altitude.
- **Boats that sail.** Each boat follows its own loop with a widening wake. Its type, hull, trim, sails, crew, hats, gear (rod, net, lobster pot or lantern), gull, size, speed and heading come from its position. A boat keeps its look when you fly back, but no two look alike. Types are sailboats, outrigger canoes, skiffs at anchor, and small fishing boats trailing their nets. About half of the possible spots have a boat. Lanterns glow only at dusk.
- **Tests.** `tests/flight.cjs` checks the hang glider: sinking over open water, no turbo, never touching the water, climbing in a thermal, the cloud-base cap, beach landings on 40 worlds, the launch and cancelling an approach. `tests/arcade.cjs` plays the craft choice, the saved choice, the controls, a beach landing and the launch.

## Unreleased — `robo-raid` branch

Not merged into `main` yet. Play this version at <https://webtools-forall.github.io/crash-club/#raid>.

### Added

- **Robo Raid, special weapons and robots.** Confetti, firecrackers, zapper, saw launcher and freeze ray. Kamikaze and shield robots, jumping, vertical aim, and an outdoor yard at dusk.
- **Bosses and floors.** Four more bosses: the mortar, the smelter, the hornet and the guardian. Six floors in total, plus a night rooftop.
- **Movement and game feel.**
  - Air dash, and a slide that rams and stuns robots.
  - Combo tiers (DOUBLÉ to LÉGENDAIRE), with slow motion on streaks, the last robot of a floor and boss kills.
  - Cinema bars.
- **Power-ups.** Bubble shield, triple shot, turbo, hourglass, magnet and bolt shower.
- **Floor tiles.** Jump pads, conveyor belts, acid, and horde alert plates.
- **Hordes.** Three waves per horde, rewarded with the rare black hole launcher.
- **New robots.** Jumper, turret and flea.
- **Rebuilt floors.** All six floors have loops. Each hides a cracked wall that an explosion opens, with a treasure chest behind it, and has a golden mini-boss: armored sentry, jumper colossus, flea mother and giant shield.
- **Twenty new weapons**, each with its own model, pickup, sound and effect:
  - pie launcher, bowling ball, popcorn, fireworks, duck mines;
  - tornado, shrink ray, gravity gun, sonic cannon, glue gun;
  - hacking darts, giant wrench, flamethrower, laser boomerang, meteor shower;
  - bolt cannon, crusher magnet, cluster bombs, water balloons, suction-cup crossbow.

  All twenty are placed on the floors.
- **Weapon tips.** Picking up a new weapon shows a one-line description of its effect.
- **Floor records and achievements.**
  - Each floor keeps its best time in `raidEtages`.
  - Nine achievements unlock once each and are saved in `raidSucces`.
  - The high score key `raidRecord` is unchanged.
- **Test browser option.** Tests accept `CHROME_PATH` to run in Playwright's headless shell. On macOS, Chrome recenters the real cursor when the game captures the pointer; the headless shell leaves it alone.

### Changed

- **Balance.**
  - A direct fireworks hit deals 7 damage, enough to destroy a sentry.
  - Meteors fall in a fixed cross that covers the marked circle.
  - The shrink ray has 5 charges and the wrench 20 swings.
  - The sonic cannon deals 3 damage.
- **Water balloons.** A wet robot takes double damage from electric hits. Each shot arcs once, in line of sight, to the other wet robots.
- **Hacked robots.** Special weapons, the zapper chain and explosions leave them alone.
- **Ground weapons.** The bowling ball, duck mines and popcorn pass under robots flying high.

### Fixed

- **Health bar.** The boss takes it from a mini-boss. It goes back to the next awake boss or mini-boss when its owner dies, instead of mixing their health and disappearing.
- **Hordes.** Waves spawn only on cells the player can reach, so a horde can no longer stall behind an intact cracked wall.
- **Jumpers.** A jumper hit mid-hop drops from where it is instead of snapping back onto its old arc.
- **Shrink ray.** It no longer lets you crush a mini-boss in one step.
- **Hacked kamikazes.** One no longer explodes on the player when its hack ends.
- **Bubble and gravity.** They no longer stack on the same robot.
- **Short taps.** A Shift or F tap shorter than one frame now dashes or fires.

## 2026-12-18 — merged into `main`

- **Robo Raid added.** A first-person shooter in Ply2D voxels with its own `#raid` route. It is the seventh game, at the end of the arcade menu.
- **Review fixes.** Robo Raid's first review fixes landed, with behavior tests.
- **Shooting feel.** Plasma recoil, explosive robot hits, combo bursts and a tactical floor map.
- **Docs.** The documentation and sharing descriptions were translated into English.
