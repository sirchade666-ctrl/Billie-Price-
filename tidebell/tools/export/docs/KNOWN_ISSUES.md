# Known issues

## Not verified
- Frame rate, heat and battery use on real phones and tablets, including the Galaxy Tab S6 Lite and Galaxy A16.
- The 8BitDo SN30 itself. Its standard Xbox layout was simulated.
- Import into engines other than Godot.

## Game
- Hard has only been balanced with an automatic player, not with people.
- The floor fix in 1.4.1 and 1.4.2 has passed every test here, but has not yet been confirmed by playing on a real device.
- A few refined frames touch the edge of their cell by 1 to 4 pixels: Snipclaw, Hushknight and Brinemaw, 2 frames each. It is not noticeable in play.

## Export
- The Godot project is a starter, without combat, puzzles, menus or saving. The finished game is in `source/`.
- In the starter, gates and other barriers are hidden so that every area can be explored.
- Water, swaying plants and glowing effects are shaders in the game, so they are plain in the GLB files.
- Outside the map edge, the starter shows a flat colour instead of the game's painted skies.
- Ground in the map GLBs is baked to one picture per map, and looks softer up close than in the game.
- Character models are dense, jointed parts without a skeleton. Retargeting other animations onto them needs a new rig.
- The sprite PNGs were rendered again without loss. The game ships compressed WebP versions, so pixels differ very slightly.
