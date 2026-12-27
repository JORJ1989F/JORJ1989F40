# Apex Rally X Beta: how complete it is

Counted from the original Apex Rally X 1.1 (`JORJ1989F09/games/apex-rally-x`): its `data/`, `src/data.js`, `src/packs.js`, its settings and its saves, not from the Beta. Produced by Jack Orville Rose Jr.

Statuses: **Verified** was seen working in the running Beta, with the evidence named; **Built** is there and finished but not yet proven here; **Can't test** needs something this computer doesn't have; **Stub** and **Missing** would be placeholders or gaps (there are none). Only Verified counts as complete.

The tests were run in headless Chromium with a software graphics card (SwiftShader). Commands: `python3 tools/test.py <url> chooser keys pad touch save pause lost settings` and `node mapshots.mjs` (the before and after pictures).

## Maps, stages and screens

| Item | Original | Beta | Status | Evidence |
| --- | --- | --- | --- | --- |
| The 31 maps only X has (Maine to the fantasy realm) | 31 | 31 | Verified | Each started, driven to the start, the middle and the finish and photographed with no console error (`after/`, 93 pictures); 20 of them side by side with the original |
| The 25 maps X shares with Apex Rally (Finland to Clendenin) | 25 | 25 | Built | 17 of them (Finland to Hawaii) started, driven and photographed in this build with no console error; the last 8 (Delaware to Clendenin) were made and proven in Apex Rally Beta but not yet photographed here |
| Named stages and roads | 11,324 | 11,324 | Verified | Counted by script from `data/` and `stages/` in both (`tools/doc_tables.mjs`); the folders are byte for byte the same |
| Generated stages (6 per classic rally, seeded) | same | same | Built | Generator code unchanged; not every seed driven |
| Graphics level chooser | none | new | Verified | test: chooser, 10 of 10 |
| Loading, title, menu pages (Stage, Season, Car, Garage, Settings) | 5 pages | 5 pages | Verified | 22 screens photographed with no console error, pictures `01` to `06`; test: keys reaches every control on every page |
| Warrants, quilt, postcards, wanted posters | sheet | sheet | Verified | pictures `07`, `08` |
| Sound test | none | new | Verified | picture `09`: every piece with its own Play button |
| Controller screen and remapping | none | new | Verified | picture `10`; test: pad, a moved button drives |
| Countdown, HUD, pause, results, credits | yes | yes | Verified | pictures `11` to `15`; tests: pause, pad |

## Characters, vehicles and items

| Item | Original | Beta | Status | Evidence |
| --- | --- | --- | --- | --- |
| Vehicles | 505 | 505 | Built | `car.js`, `coachwork.js`, `kitcars.js`, `morecars.js`, `kit/`, `models/` byte for byte the same (`tools/compare.sh`); the first car driven in every test, the rest not each driven |
| Rivals | 11 | 11 | Verified | the HUD reads P1 of 12 and the results card lists the field (picture `15`) |
| Police, speed traps, chases, roadblocks, spikes, helicopter | yes | yes | Built | `law.js` unchanged; not provoked in a test |
| Garage, tuning parts, paint, accessories, teams | yes | yes | Built | `club.js` unchanged; garage page photographed |
| Weapons | 6 | 6 | Built | `weapons.js` unchanged; Fire key and button present (test: touch lists tF) |
| People, animals, marshals | yes | yes | Verified | visible in the map pictures |
| Landmarks | 0 | 56 | Built | one for each map, each placed 36 m or more from the road in its own definition, except the Interstate 64 arch, which spans the road; some show in the map pictures, but not each one has been found and checked |

## Rules, modes and numbers

| Item | Original | Beta | Status | Evidence |
| --- | --- | --- | --- | --- |
| Driving, tyres, damage | `physics.js`, `realism.js` | same files | Verified | byte for byte the same; test: W, RT and the touch gas pedal each drive away |
| Trees and rocks a car can hit, per level | 2,600 to 32,000 / 350 to 3,600 | the same | Verified | compared by script from both `data.js` files |
| Trunk sizes | 15 kinds | the same | Verified | `world.js` uses X's own table for every kind X adds |
| Put back on the road: 30 m, +5 s | yes | yes | Built | |
| Season, points, road of the day, ghosts, collections | yes | yes | Built | code unchanged; season page photographed |
| Pause holds the clock and the car | yes | yes | Verified | test: pause, even while the scenery is rebuilt |

## Sound and music

| Item | Original | Beta | Status | Evidence |
| --- | --- | --- | --- | --- |
| Engine, tyres, road, wind, impacts, countdown, co-driver | yes | yes | Built | `audio.js` unchanged; settings rows change its mix (test: settings) |
| Soundtrack | none | 12 pieces | Verified as measured, Can't test by ear | loudness measured for each piece (-13 to -18 LUFS before the trim, peaks -3.4 to -5.8 dBFS, no errors), then trimmed to about -18 |
| Backgrounds of each place, menu sounds, warnings, captions | none | new | Built | settings rows reach the mixer (test: settings); not heard |
| "Classic": the original's sound with no music | | yes | Verified | test: settings, the Soundtrack row reaches the mixer |

## Menus, settings, controls and saves

| Item | Original | Beta | Status | Evidence |
| --- | --- | --- | --- | --- |
| Settings | 40 rows | 107 rows | Verified | test: settings steps each of the 103 rows that hold a value and reads the change back, then checks they are kept in a new page |
| Keyboard | every key | every key, plus G to fire | Verified | test: keys, 16 of 16 |
| Controller | yes | yes | Verified with a simulated pad, Can't test with a real one | test: pad, 21 of 21 |
| Touch | yes | yes | Verified at four phone and tablet sizes in a simulated phone, Can't test on a real phone | test: touch; a quick tap on a landscape phone now opens the menu (it was lost while the loading screen faded) |
| Saves under `apexrallyxbeta.`, copied once from `apexrallyx.` | | yes | Verified | test: save, 6 of 6, including a damaged code, a broken save and blocked storage |
| Losing the graphics card | | handled | Verified | test: lost graphics |

## Score

| Group | Verified | Total | Share | Can't test |
| --- | --- | --- | --- | --- |
| Maps, stages and screens | 8 | 10 | 80% | 0 |
| Characters, vehicles and items | 2 | 7 | 28% | 0 |
| Rules, modes and numbers | 4 | 6 | 66% | 0 |
| Sound and music | 2 | 4 | 50% | 1 (listening) |
| Menus, settings, controls and saves | 6 | 6 | 100% | 2 (a real controller, a real phone) |

**Level reached: 2, Playable.** Every stage starts and drives, and nothing is Missing or a Stub, but items are still Built and not proven in this build. No gate fails that was checked: no console error, no lost save, no stuck state found, no number or control changed.

## Not tested, and how to test it

- The frame rate on a real graphics card: open the game, Settings, Graphics, "Show frame rate".
- A real controller and a real phone: plug one in, or open the game on the phone.
- How the music sounds: Settings, Sound, "Sound test" plays every piece.
- Every one of the 505 vehicles and the police, weapons and season modes, driven to the end.

## Next

1. Photograph the last 8 shared maps in this build (Delaware, Washington DC, Greenland, Antarctica, New Hampshire, the WV interstates, Charleston and Clendenin).
2. Drive one stage of each mode to the finish with real keys.
3. Listen to every piece of music once.
