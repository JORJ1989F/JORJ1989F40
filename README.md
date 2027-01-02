# JORJ1989F40

Produced by Jack Orville Rose Jr.

## Apex Rally X Beta 0.9

`games/apex-rally-x-beta/` is a 4K remaster of Apex Rally X. The original stays as it was in `JORJ1989F09/games/apex-rally-x`. It starts from the original, brings over the ground, woods, light, landmarks and road-book menus of Apex Rally Beta (`JORJ1989F21`), carries them to the 31 rallies only X has, and adds a soundtrack.

It is published at completeness level 2, Playable: every stage starts and drives, and some parts are not yet proven. `games/apex-rally-x-beta/REMASTER.md` says what changed and `COMPLETENESS.md` what is proven and what is left.

`games/shared/` holds the shared scripts the game uses.

Play: `games/apex-rally-x-beta/index.html` once GitHub Pages is on for this repository (Settings, Pages, branch `main`, folder `/`).

## Ragtag Ruckus 1.1

`games/ragtag-ruckus/` is a 4K platform fighting game with the characters of the other games in it: 2,015 fighters in 131 groups, 312 maps (two in the style of every game, and 50 tournament maps) and five items from every game. The fighters, maps and items are lists in `js/roster-data.js`, `js/maps.js`, `js/scenery.js` and `js/items.js`. Versus for up to four, a gauntlet of eight fights, and training.

Play: `games/ragtag-ruckus/index.html`.

## The play box, 4K and the F10 menu

Every game page here loads `games/shared/screen.js` first. It starts the game in a box half as wide and half as high as the screen, sets the picture to 4K detail (full screen is 3840 x 2160, the box is its share of that), and lowers the detail by itself if a game runs slow. Phones and tablets fill the screen and keep the game's own detail.

**Big picture** (fills the window) and **Full screen** are buttons under the box, in the top right corner when there is no box, and Alt+Enter works everywhere. A game with its own box tells `screen.js` about it through `window.Box` (`set()` with either `third` or `mode`).

Press F10, or the button under the box, for the options menu (`games/shared/options.js`): more than 200 settings that work in every game. They cover game speed (slow motion to 8x, pause, frame by frame), shaders and filters (2x to 12x upscaling, SuperEagle, 2xSaI, xBR, CRT screens, palettes, art styles; `games/shared/shaders.js`), world mods for 3D games, sound, key and controller remapping, turbo, on-screen readouts, pictures, video recording and presets. Everything starts as the game was made.

Save states are in the same menu: they keep the game's saved progress in slots in your browser, and can be exported to a file and imported again, for one game or for all of them. Loading one restarts the game from that progress.

Adding a game: put `<script src="../shared/screen.js" data-game="folder-name"></script>` straight after `<head>`.
