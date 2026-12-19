# Building a game for Pixel Club

[Gallery](../README.md#game-gallery) · [Art direction](DIRECTION-ARTISTIQUE.md) · [Original prompts](PROMPTS.md) · [Build and test](DEVELOPPEMENT.md)

Start with one moment a player should want to repeat. Write down what happens when the player presses a button, what keeps moving after release, and how the player knows the action worked. Prototype that moment before adding levels or a shop.

## Pick the closest working example

| Player experience | Code to read | What to keep when you change the genre |
| --- | --- | --- |
| A heavy vehicle takes a ramp at an angle | [Monster Truck](../monster.js), [drive](../physics.js) | Separate heading from velocity. Carry the sideways component through takeoff. Let the shadow show height. |
| A precise impact sets off a pileup | [Crash Club](../play.js), [damage](../damage.js) | Give the player a landing sight. Trigger particles, sound and score from the same collision. |
| A tiny car has to stay with the pack | [Salon GP](../salon.js), [Pocket GP](../pocket.js) | Frame the group and signal danger before elimination. Test a recovery from the back. |
| A chase leaves just enough time to make a purchase | [HEAT](../heat.js), [openArmory](../play.js) | Put price and effect on the choice. Show why a choice is unavailable. Confirm only a successful purchase. |
| Exploring a quiet world | [Free Flight](../glide.js), [chart](../atlas.js), [islands](../shore.js) | Use a seed to replay a world. Let the camera follow momentum. Leave space between sounds. |
| An immediate kick or shot | [Super Strike](../foot.js), [Robo Raid](../raid.js) | Separate contact, travel and impact. Tie visual feedback to the instant the hit registers. |

## Keep the simulation easy to test

[Monster Truck](../monster.js) exposes its arena before it initializes the screen. [Its tests](../tests/monster.cjs) can steer the truck without a canvas, a sound device or a browser. Use this split when starting a new prototype.

1. Store the scene, timers and a queue of one-time events in a simulation object. Let keyboard, touch and gamepad inputs feed the same actions. Distinguish a held direction from a new press.
2. Advance the simulation in seconds. Cap the elapsed time after tab suspension and split long frames into small steps. Monster Truck uses up to 1/120 s per step.
3. Draw once per animation frame and drain each event once. A landing that remains visible for 20 frames still produces one impact sound. Clear held inputs on pause or focus loss.
4. Save records under a new game-specific key. Handle missing or unavailable storage. Never reuse another game's high-score key.

Use [Sprite Stacking](https://sprite-stacking.dev/) for the miniature silhouette and [Ply2D](../vendor/ply2d/README.md) for a working voxel example. Start with [cars.js](../cars.js) for vehicles or [aircraft.js](../aircraft.js) for planes. Cache the static scenery and repeated sprite angles. Keep pixel smoothing off after resizing the canvas. Check the silhouette, ground shadow and touch targets at phone size.

## Give each menu action one sound

The arcade build loads [Cuelume](../vendor/cuelume/README.md) and [menu-sound.js](../menu-sound.js) once. Use the same decision handler for arrows, taps and keyboard shortcuts. The argument after the cue is negative for a backward step, including when a carousel wraps.

```js
function moveChoice(step) {
  const next = (choice + step + options.length) % options.length
  if (next === choice) return
  choice = next
  MenuSound.play('game', step)
  drawChoice()
}

previous.onclick = () => moveChoice(-1)
next.onclick = () => moveChoice(1)
// In the existing keyboard handler, call moveChoice(-1) or moveChoice(1).
```

| Decision | Call | Example |
| --- | --- | --- |
| Change cartridge | `MenuSound.play('game', step)` | [Arcade](../arcade.js) |
| Select a model, finish or map | `play('vehicle', step)`, `play('paint', step)`, `play('circuit', step)` on MenuSound | [Garage](../play.js) |
| Toggle an option | `MenuSound.play('toggle', on ? 1 : -1)` | Music in [Sky Bandits](../sky.js) |
| Open or dismiss a panel | `MenuSound.play('open')` or `MenuSound.play('close')` | HEAT armory |
| Accept or refuse a purchase | `MenuSound.play('confirm')` or `MenuSound.play('error')` | Close silently after a successful purchase so only the confirmation sounds. Explain refusals in text. |
| Pause or resume | `MenuSound.pause(paused)` | Automatic pauses in hidden or unfocused tabs stay quiet. |
| Mute the current game | `MenuSound.setMuted(muted)` | Pass the same boolean to the gameplay mixer. The lobby preference remains independent. |

Ordinary fragment links to a game or back to the arcade already play launch and return cues. [router.js](../router.js) leaves up to 95 ms for the attack before reloading. Keep initial rendering, hover, swipes and unchanged selections silent. Preserve existing sounds for engines, weapons, goals and other gameplay. Leave visual feedback in place with all audio disabled.

The lobby speaker stores the shared menu preference in `pixelClub.menuSound`. A game can silence its own cues until the next reload. Audio starts from a player action. The standalone Pocket GP build keeps its original audio and uses optional calls to the shared menu helper.

## Connect a new cartridge

- Create a French HTML template and a JavaScript entry point at the root. Keep the existing template markers. Use a unique lowercase route and a link to `#arcade`.
- Register the template, dependencies and conditional entry script in [build.py](../build.py). Add the fragment and page title in [router.js](../router.js). Keep the build offline and preserve embedded license notices.
- Append the cartridge in [arcade.js](../arcade.js) and draw its cover. The first entry opens by default and existing artwork uses numeric indices.
- Add the template and files to [tests/check.py](../tests/check.py). Update the count and navigation path in [tests/arcade.cjs](../tests/arcade.cjs). Add a deterministic test of the signature action, including a failed attempt.
- Add the playable link, screenshot, controls and credits to the repository. Update the pause help, developer guide and game count.

Run the [verification commands](DEVELOPPEMENT.md#tests). Try a cold start, rapid selection, a backward wrap, launch, pause, resume, mute, reload and return. Test both a narrow touchscreen and a keyboard. Listen for doubled clicks and verify that a game remains playable when audio is unavailable.
