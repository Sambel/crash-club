# Pixel Club art direction

[Game gallery](../README.md#game-gallery) · [Design prompts](PROMPTS.md) · [Renderer guide](../vendor/ply2d/README.md)

**Tiny toys with real weight.** A few pixels of helmet tell you where the pilot sits. A van leans into a turn. A ribbon of foam traces the path of a wing. These details establish scale and show players how their actions affect the world.

> “For Crash, we went for that Hollywood feel. Here, we’re going for freedom and atmosphere.” — [Sky Bandits brief, translated from French](PROMPTS.md#sky-bandits)

Start with what the player should feel. Then decide how the camera, scenery, and sound respond in the two seconds after an action.

## Shared visual language

- **Silhouette.** Start with [Sprite Stacking](https://sprite-stacking.dev/). Exaggerate the detail that makes an object recognizable at gameplay size. Give a biplane two distinct wings, a freeze van a satellite dish, and a getaway van a bag of cash hanging out the back.
- **Volume.** Use a few flat shades to separate the lit face, side, and underside. Add a dark outline where the silhouette breaks. Keep the ground shadow visible when a vehicle takes off and the pixels sharp as the view scales.
- **Scale.** Pick an object of familiar size. One oversized toy brick establishes how small the cars are. Over the lagoon, the gap between the biplane and its shadow grows until the whole island fits in the frame.
- **Readability.** Players should see where they are, what decision comes next, and what their last action did. Save big comic-book lettering for rare events. Keep everyday controls and warnings small and close to the action they affect.
- **Motion.** Cache expensive scenery and sprite angles. Separate simulation from drawing. Check quick changes of direction and falling particles on a narrow screen.

### Color and typography

These colors come directly from the games. Choose the combination that suits the scene.

| Role | Starting colors | Where to look |
| --- | --- | --- |
| Ink, background, and light text | `#101128` · `#FFFAF0` | [Arcade menu](../arcade.html), title shadows, and buttons |
| Actions and rewards | `#FFDF49` · `#FFDC47` | Start buttons and score payouts |
| City at night | `#161A35` · `#32F6E1` · `#FF4265` | [HEAT](../heat.js), dark asphalt, freeze effects, and alerts |
| Water and reefs | `#11479E` · `#079FD3` · `#67EFCF` | [Lagoon](../lagoon.js), deep water and shallows |
| Warm subject against a cool background | `#F53436` · `#FFF1CC` | [Biplane](../aircraft.js), fuselage and wing stripes |

Use **Press Start 2P** for a prominent number or a short command. **Barlow Condensed** leaves more room for labels, speech bubbles, and controls. Pair a warning color with a shape or motion that points toward the threat.

## Menu feedback

A cartridge clicks into place, a paint change makes a small pop, and a circuit slides into view. Give each decision a distinct sound and keep continuous motion quiet. The [interaction guide](GAME-PATTERNS.md#give-each-menu-action-one-sound) maps these sounds to the shared helper.

## Crash Club — a Hollywood stunt

[See the pileup](images/crash-autoroute.jpg) · [Play the highway map](https://sambel.github.io/crash-club/#highway)

The shot to get right is the moment the car leaves the bridge. Show both streams of traffic early enough for the player to aim for a moving gap or a heavy truck. In New York, keep the fork around the red steps visible during the jump.

1. **Approach.** Pull the camera back as speed builds. Chevrons mark the line and warnings give the player time to correct it.
2. **Impact.** Slow time as the first car spins off the ground. Trigger the impact sound and camera jolt from the same collision.
3. **Chain reaction.** The blast reaches nearby cars. Metal buckles and more vehicles collide. Reserve fireballs for severe hits. Widen the shot as the wreckage spreads.
4. **Payoff.** Show each payout where the damage happened. Give a rank increase its own comic-book burst. Players should be able to tell which part of the stunt earned the most.

**Playtest.** Repeat the approach and change the timing of the detonation. Mute the audio and ignore the score. Can you see how the cars' trajectories changed?

Start with `collide`, `explode`, and `wave` in [physics.js](../physics.js), `crumple` in [damage.js](../damage.js), the effects in [fx.js](../fx.js), and the camera in [play.js](../play.js).

## HEAT — a chase from the getaway van

[See the interception](images/heat-drone.jpg) · [Play HEAT](https://sambel.github.io/crash-club/#heat)

The heist should be obvious before anyone reads the objective. The rear gunner, cash bags, and loose bills blowing down the road tell the story. A reinforcement drifts into frame, pulls alongside the convoy, and adjusts its position. The passenger belongs in the vehicle's silhouette.

Follow a burst of fire from the gunner's movement to the muzzle flash, the hits on the bodywork, and the pursuing driver's reaction. A cash register punctuates the payout. Save slow motion for big events and speech bubbles for moments when a crew member has something to say.

**Playtest.** Ignore the card names. Can you identify a reinforcement's specialty, spot an incoming threat, and pick out the drone's target in the same wave?

Read [crew.js](../crew.js) for passengers, [heat.js](../heat.js) for reactions, and `droneShot` and `cashRegister` in [audio.js](../audio.js).

## Sky Bandits — the joy of staying airborne

[See a low pass](images/sky-lagon.png) · [Take off](https://sambel.github.io/crash-club/#sky)

Focus on a low turn over the lagoon. The wing dips, the nose turns, and momentum carries the plane through the bend. The camera looks ahead while keeping part of the wake in view. Once the plane straightens, the foam still shows the curve.

As the plane climbs, spray falls away, the shadow recedes, and clouds pass under the wings. Wind takes over from the sound of the water. Birds, sailboats, and rays give players reasons to change course. The chart gradually reveals each new archipelago. As the wings fold above the clouds, the engine fades away and the archipelago gives way to a sunlit planet. Mission brings back targets, rings, and scoring.

**Playtest.** Fly for twenty seconds without an objective. Dive, carve an S, release the boost, and climb. Listen to a replay with your eyes closed. Can you hear when the plane gets close to the water?

Read `update`, `wake`, `vapour`, and `createAmbience` in [glide.js](../glide.js), `camera` in [sky.js](../sky.js), and the island generator in [lagoon.js](../lagoon.js).

## Three more ways to set the pace

| Game | Feeling | What to test |
| --- | --- | --- |
| [Salon GP](../salon.js) | The fear of losing the pack | Drift into a corner, release at the right moment, and boost back into contention. Keep the rival you can still bump in view. |
| [Pocket GP](../pocket.js) | Finding your way around a miniature circuit | Follow the “TOI” (“YOU”) marker, find the checkered line, and listen for the alarm to speed up near the screen edge. |
| [Super Strike](../foot.js) | The weight of the ball and the timing of a shot | Compare a short pass with a charged shot. Watch the gauge, the ball's height and trail, and listen for the kick and the crowd's response. |

## Taking the style into first person

A first-person shooter can keep the chunky pixel shapes, flat lighting, humor, and responsive objects. [Ply2D](https://github.com/danielwh2/ply2d) can generate multiple views of a prop. The scene renderer still needs to handle perspective, scaling with distance, and occlusion behind walls.

In [Robo Raid](ROBO-RAID.md), glowing eyes and visors mark weak spots. Aim at one and watch the crosshair turn gold. Step sideways behind a crate and watch it block the shot. [raid.js](../raid.js) uses the visible pixels from the same rendering pass to decide what you hit.

Start with one room, one handheld object, and one moving target. Watch how the foreground reveals the room as you move. Give each material a distinct reaction to a hit. For a chaotic scene, send a sign flying and let the pieces scatter. For exploration, draw the player toward a passage with light and sound. Try the [sample FPS brief](PROMPTS.md#a-first-person-shooter).
