# Credits and assets

## Rendering

[Ply2D v0.1.1](https://github.com/danielwh2/ply2d/tree/v0.1.1) by Daniel White, [MIT license](vendor/ply2d/LICENSE). The [bundled renderer guide](vendor/ply2d/README.md) lists the four modules we use. [aircraft.js](aircraft.js) builds the aircraft and [sea-fleet.js](sea-fleet.js) builds the four boats in Sea Bandits. Cars use the custom renderer in [cars.js](cars.js).

## Fonts

- Press Start 2P by The Press Start 2P Project Authors, [SIL Open Font License 1.1](press-start-2p-LICENSE.txt).
- Barlow Condensed by The Barlow Project Authors, [SIL Open Font License 1.1](barlow-condensed-LICENSE.txt).

## Music and sound effects

- [Cuelume 0.2.10](https://github.com/danielwh2/cuelume) by Daniel Belyi, [MIT license](vendor/cuelume/LICENSE). [Integration notes](vendor/cuelume/README.md) cover the vendored Web Audio synthesizer used in arcade menus.

- [midnight.py](midnight.py) and [neon.py](neon.py) generate **Dernière sortie** and **Neon Vice**. Free Flight also synthesizes ambient audio in [glide.js](glide.js).
- Sea Bandits uses **Corail**, an original 64-second instrumental loop, and seven [naval effects](sounds/sea/) created with Sound / AudioGen. [The mixer](sea-sound.js) adds a synthesized engine, whistles and reward tones and reuses the [Crash Club explosion](sounds/mechanical_explosion.mp3).
- [Car Brake Crash](https://soundbible.com/1757-Car-Brake-Crash.html) by Cam Martinez, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The game uses trimmed and remixed excerpts.
- The in-game credits in [shell.html](shell.html) also list CC0 sound effects by Spring Spring, Brian MacIntosh, and Till Behrend, plus a scream by NeoPhyTe credited as public domain. The archive lacks individual source links for some of these samples.

These notices cover the listed assets. The repository does not specify a separate project-wide license for its own code.
