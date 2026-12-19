# Pixel Club contributor instructions

## Before editing

- Read [README.md](README.md) and the [developer guide](docs/DEVELOPPEMENT.md) to identify the game and its dependencies. Check `git status --short` and preserve work in progress.
- For a new game or changes to game feel, read the [art direction guide](docs/DIRECTION-ARTISTIQUE.md) and [design prompts](docs/PROMPTS.md). The original visual reference is [Sprite Stacking](https://sprite-stacking.dev/). Match the effects to the desired experience, from Hollywood stunts in Crash Club to the freedom of flying in Sky Bandits.
- For a new game, read [Game patterns](docs/GAME-PATTERNS.md) and choose a working reference. Keep simulation and rendering separable, share actions across keyboard and touch, and test the signature action at several frame rates.
- Source files live at the repository root. Game HTML files are templates. Edit the JavaScript, HTML, or Python sources and regenerate the outputs. The next build overwrites direct edits to `index.html`.
- Preserve public URL fragments, especially `#heat` and `#sky`. The first entry in the `games` array in `arcade.js` is the default menu selection.

## Project constraints

- Keep the arcade self-contained, the in-game interface in French, and the pixel art sharp. Preserve keyboard and touch controls. Test every game that uses a shared module you change.
- Respect dependency order in `build.py`. Preserve the `<!-- BUILD_CSP -->` and `/*BANK*/{}` markers. The build computes the Content Security Policy after embedding assets. Investigate hash mismatches at the source.
- Edit `aircraft.js` for planes and start with `cars.js` for vehicles. The files under `vendor/ply2d/` are a pinned copy of the renderer. Follow the [update guide](vendor/ply2d/README.md) when changing versions.
- Preserve credits, licenses, compatibility with existing local high scores, and audio activation on user input. Personal tracks selected in HEAT stay in the browser.
- Use [menu-sound.js](menu-sound.js) once per user decision. Keep initial rendering and hover silent. Call `MenuSound.pause(paused)` and `MenuSound.setMuted(muted)` on state changes. Keep gameplay effects in the game mixer. Follow the [Cuelume guide](vendor/cuelume/README.md) for vendor updates.
- When changing controls, update in-game hints, the pause screen, tests, and the README.

## Verify and deliver

1. From the root, run `python3 build.py` and `python3 tests/check.py`. For menu or navigation changes, run `node tests/menu-sound.cjs`. For standalone Pocket GP, also run `python3 build-pocket.py`.
2. For browser tests, install test dependencies with `npm ci --ignore-scripts` and run `npm test` with Chrome installed. For visual or physics changes, play the affected sequence and check a narrow touchscreen layout too.
3. Review `git diff --stat` and `git diff --check`. Include `index.html` whenever the bundle changes. Keep offline copies, video captures, WAV files, secrets, and caches local.
4. Report the tests you ran and any hardware limitations. Pushing to `main` updates the public site. Follow the user's publishing instructions.
