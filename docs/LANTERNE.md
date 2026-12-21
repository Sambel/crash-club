# Gardiens de la Lanterne

[Play](https://sambel.github.io/crash-club/#lanterne) · [lantern.js](../lantern.js) · [lantern.html](../lantern.html) · [Tests](../tests/lantern.cjs)

A survival game seen from above. Night has fallen on a village and the shadows crawl toward its last lantern. The guardian moves and their skills strike on their own. Defeated shadows leave experience gems. Each level offers three cards: a new skill, a stronger skill or a passive bonus. At 6:00 the Shadow King arrives. Defeat him and the sun rises.

**The feeling.** The player should feel their guardian grow over one night, from a lone sword swing to a storm of axes, knives and fire. Every card changes how the next minute plays.

## Controls

| Action | Keyboard | Touch | Gamepad |
| --- | --- | --- | --- |
| Move | WASD, ZQSD or arrows | Drag anywhere: a stick appears under your finger | Left stick or D-pad |
| Pick a card | 1, 2, 3, or arrows then Enter | Tap the card | D-pad then A |
| Pause | P or Escape | PAUSE | Start |

The skills fire on their own. Stand near the lantern to recover 2 HP per second.

## Stage 1: the Warrior

The guardian is a warrior. Warriors use skills rather than spells. Other classes come in later stages and will play differently. A mage will rely on spells and mana, and a priest on blessings and healing.

### Skills

The guardian holds up to six skills and six passives. Each goes up to level 5.

| Skill | Effect | Notes |
| --- | --- | --- |
| Épée | Slashes the nearest shadow in front | Starting skill. Level 3 also strikes behind you. |
| Haches tournoyantes | Axes circle around you | One to four axes |
| Couteaux de lancer | Throws at the nearest shadow | Level 4 knives pierce three shadows |
| Cri de guerre | A ring that pushes back and stuns | Briefly opens a gap in the horde |
| Marteau sismique | Strikes the ground among the shadows | A gold circle shows the impact before it lands |
| Bouclier à pointes | Hurts the shadows that touch you | Close-range aura |
| Javelot | Pierces every shadow in a line | Thrown in your direction of travel |
| Fiole de feu | Leaves a burning pool | Flames light up the night |

### Passives

Armure (−1 damage per hit), Vigueur (+20 max HP), Bottes de course (+8% speed), Aimant (+35% pickup radius). Gems, chickens, horns and chests inside the pickup radius (48 px) hop back, then fly to the guardian, faster and faster, Force (+10% damage), Entraînement (−7% cooldowns), Régénération (+0.3 HP/s).

A card always offers a skill while a skill can still be added or improved. When everything is maxed out, the card is a roast chicken worth 30 HP.

### Shadows

| Shadow | Behaviour | From |
| --- | --- | --- |
| Ombrelin | Walks straight at you | 0:00 |
| Chauve-souris | Fast and zigzags | 1:30 |
| Goule | Slow and tough | 2:00 |
| Sanglier noir | Stops, flashes, then charges | 3:00 |
| Elite | A larger shadow with a gold outline every 75 seconds. It drops a chest worth a free upgrade. | 1:15 |
| Nuée | A ring of ombrelins closes in | 1:00, 2:30, 4:00, 5:15 |
| Roi des Ombres | Summons ombrelins and slams the ground after a red warning circle | 6:00 |

Shadows gain health over time: ×(1 + 0.1·m + 0.03·m²) after m minutes. Reinforcements stop when the king appears. Only his summons join the fight. Rare drops are the roast chicken (+30 HP) and the rallying horn, which pulls every gem to you.

### Balance

Three autopilots played full nights while the numbers were tuned. Their results are the baseline for future changes, and the last one is part of [the tests](../tests/lantern.cjs):

- A guardian who stands still falls at about 1:30.
- A guardian who runs in circles around the lantern falls at about 1:45.
- A guardian who wanders at random but steps away from the shadows that touch them lasts four to six minutes.
- A guardian who keeps their distance and goes back for gems reaches dawn at about 7:50, at level 22.

Records are saved in `lanternRecord`: longest night, shadows defeated, level reached and whether dawn came.

## Under the hood

- `Night` in [lantern.js](../lantern.js) is the simulation. It advances in steps of at most 1/90 s and queues one-time events such as `slash`, `kill`, `level`, `boss` and `victory`. It uses a seeded random generator, so the same seed and the same inputs replay the same night.
- The screen code drains these events once per frame to trigger particles, floating damage numbers and sounds. Sounds are short Web Audio synths, rate-limited so a horde does not saturate them.
- The sprites are letter grids in `ART`, coloured by the `PAL` palette and cached as tiny canvases. The night is a dark layer with holes cut around the guardian, the lantern, the fire pools and big gems.
- The scenery is drawn per 160-pixel tile from a hash of its position. A trip around the village always finds the same trees and graves.
- [tests/lantern.cjs](../tests/lantern.cjs) checks:
  - the sword at 30, 60 and 144 Hz;
  - range;
  - level-up cards;
  - skill slots;
  - armour, invulnerability frames and lantern healing;
  - a failed run;
  - determinism;
  - the king and dawn;
  - the gem cap.

## Next stages

1. More weapons and passives, evolutions when a skill and a passive both reach their maximum, and more shadow types.
2. New classes: a mage with spells and mana, a priest with blessings and healing, and a ranger.
3. Several nights with their own places and bosses, plus a camp with permanent upgrades.
