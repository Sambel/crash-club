# Changelog

Notable changes to Pixel Club. The game guide for Robo Raid is [docs/ROBO-RAID.md](docs/ROBO-RAID.md).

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
