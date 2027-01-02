# Tidebell: The Unrung King — engine export 1.4.2

All the art, sound, data and code of Tidebell in open formats, for use in Godot, Unity, Unreal or any other engine.

## Start here

| You want to | Open |
|---|---|
| See it running in Godot | Open `project.godot` in Godot 4.6, then press Play. See `docs/IMPORT_GODOT.md` |
| Use Unity, Unreal or another engine | `docs/IMPORT_OTHER_ENGINES.md` |
| Know what a file or field means | `docs/FORMATS.md` |
| Run or change the finished game | `source/README.md` |
| See what was tested, and what was not | `docs/TEST_RESULTS.md` and `docs/KNOWN_ISSUES.md` |

The Godot project is a **starter**. You can walk all 12 maps, jump, dodge, swap weapons, play the attack animations and talk to people. Combat, puzzles, menus and saving are finished in the web and Android game (`source/`), and would be ported from there.

## The three ZIP files

Unzip them into the same place, and they join into one folder.

1. **Main**: everything for the Godot project and for other engines, with the refined art
2. **Source and originals**: complete source code, the original (`painted`) sprites and the original character models
3. **Extras**: the other four character styles, and lossless WAV music

## Contents

| Folder | What is inside |
|---|---|
| `sprites/refined/` | The current look: 34 sheets (3 hero, 13 townsfolk, 12 monsters, 6 bosses) and 14 portraits, lossless PNG with transparency |
| `sprites/painted/` | The original look, same sheets and layout. `storybook`, `inked`, `weathered` and `gilded` are four more alternatives |
| `sprites/animations.json` | Every clip: frames, speed, looping, pivot, world size |
| `sprites/atlas/` | One TexturePacker-style JSON per sheet |
| `sprites/godot/` | One SpriteFrames resource per sheet |
| `models/characters/` | The 3D figures behind the sprites as animated GLB, `refined` and `original` |
| `models/props/` | 90 GLB props: houses, trees, chests, puzzle pieces and more |
| `maps/glb/` | The 12 maps as 3D scenes |
| `maps/json/` | The same maps as grids and lists: walkable cells, heights, objects, colliders, exits |
| `textures/` | 48 tiling textures, plants and skies, PNG |
| `audio/music/` | 13 seamless loops as `wav`, `ogg`, and the MP3s the game uses (`mp3_game`) |
| `audio/sfx/` | 51 effects as `wav` and `ogg` |
| `data/` | Levels, weapons, items, skill tree, monsters, bosses, puzzles, world settings |
| `story/` | Scenes, dialogue, quests, chests, endings |
| `config/` | Controller, keyboard, touchscreen and default settings |
| `fonts/` | The two open-licence fonts |
| `source/` | Complete source code, formatted and not minified, with tests and asset generators |

The sheets are generated from the 3D figures, so the sprites and models match.
