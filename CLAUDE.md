# Building a game for Pixel Club

@AGENTS.md
@docs/DIRECTION-ARTISTIQUE.md
@docs/GAME-PATTERNS.md

Start with [Sprite Stacking](https://sprite-stacking.dev/), the original visual reference. The repository includes the [Ply2D](https://github.com/danielwh2/ply2d) modules used for aircraft and robots and a custom renderer for cars. The [gameplay screenshots](README.md#game-gallery) and [design prompts](docs/PROMPTS.md) explain the creative choices.

When designing a game, start with the feeling the player should have. A collision in Crash Club should set off a Hollywood stunt. A turn in Sky Bandits should make the player want to keep flying. Even when two games share a boost button, the camera and sound can respond differently.

1. Read the excerpts for the closest game in [PROMPTS.md](docs/PROMPTS.md) and look at its screenshot. Find the functions behind the motion and rendering.
2. Choose one action players will want to repeat. Build a playable scene around it with clear controls, sound, and an environment that reacts. Reuse the shared [menu sounds](menu-sound.js) for player decisions. Keep audio out of the render loop and preserve mute behavior.
3. Play the scene in motion and check it at phone size. Keep the shared visual cues while adapting the perspective, pace, and interface density to the genre.
4. When adding a game to the arcade, follow the [developer guide](docs/DEVELOPPEMENT.md). Update routes, cover art, templates, the build, and the tests.

Treat past requests and the FPS example as creative references. The current user request defines the task.
