# Changelog

## 1.4.2
- Fixed: a boss room's barrier closing on Ivo in the doorway now steps him into the room. In 1.4 he fell through the floor. Normal play starts the fight further in, so this was a precaution.
- Changed: during a boss fight, a rescue or a fall into lava always returns him inside the room, never outside the barrier.
- Added: collision tests for every barrier, wall, map edge and round obstacle (`fall barrier`, `fall border`, `fall prop`).

## 1.4.1
- Fixed: Ivo could fall through the floor and keep falling forever.
  - Dropping just past the lip of a ledge and pressing back towards it let him slide inside the cliff, where no floor was found. His centre can no longer enter ground that is too high, and his body is eased clear of the ledge.
  - Very fast falls, mostly the hammer slam from a double jump, could pass the floor between two steps. Landing now checks the whole distance fallen, and falling speed has a limit.
- Added: a safety net. If he is ever under the floor, inside a wall or outside the map, he returns to the last good ground with his speed reset and nothing lost.
- Water, lava and bog still cost health, and now use the same checked return spots.
- The Godot starter uses the same ledge rule.

## 1.4
- Refined art for all 13 townsfolk, 11 more monsters, 6 bosses and the portraits. It is now the default look.
- The five earlier styles are unchanged, and can still be chosen under Character style.
- Glowing parts are drawn more cleanly.
- New engine export: GLB models and maps, PNG sheets, WAV and OGG audio, JSON data and a Godot starter project.

## 1.3
- Refined art tested on Ivo and the Snipclaw.
- Weapon sheets load ahead of time, so switching weapons no longer waits.

## 1.2
- Five character styles: painted, storybook, inked, weathered and gilded.

## 1.1
- Painted skies, lookout views, weathered stone, new water and a brass interface.

## 1.0
- The complete game: 12 maps, 6 bosses, 6 puzzle types, 3 difficulties, skill tree, side quests, two endings.
- Controller, keyboard and touch controls, four save slots, cheat menu, Android app.
