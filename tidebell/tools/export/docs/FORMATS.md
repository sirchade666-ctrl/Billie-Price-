# File formats

## Sprite sheets

`sprites/animations.json` describes all sheets, and applies to every style. Each sheet is a grid of square cells holding 8 directions in order: front, front right, right, back right, back, back left, left, front left. "Right" is the right side of the picture.

| Field | Meaning |
|---|---|
| `cell` | Cell size in pixels |
| `columns`, `rows` | Grid size |
| `framesPerDirection` | Cells used by one direction |
| `worldSize` | Width and height of a cell in world units |
| `footLine` | Where the feet stand, 0 top to 1 bottom |
| `clips` | `first` cell within a direction, number of `frames`, `fps`, `loop` |

Clips: hero `idle run jump dash atk1 atk2 atk3 cast hurt die`; townsfolk `idle`; monsters `idle walk atk hurt`; bosses add `cast`.

## Models

GLB 2.0. Characters face +z and stand on y = 0. They move as jointed rigid parts (animated nodes, no skin), with the same clip names as the sheets. Colours are stored in the vertices, and faces are a small embedded texture.

They were built to be rendered into sprites, so they are dense: 3,000 to 192,000 triangles. Reduce them before putting many in a mobile scene.

Two unusual extras in the map files can be ignored by any reader: the `_SPLAT` vertex attribute (ground texture weights), and `extras` on nodes and materials.

## Maps

`maps/glb/<map>.glb` has three groups:

- `static`: ground, cliffs, buildings, plants
- `objects`: things the game moves, opens or removes. `chest_2_20` is entity 20 in the JSON file, and has a matching empty under `markers`
- `markers`: empties for spawn points, entities and lights, with their settings in `extras`

`maps/json/<map>.json`:

| Field | Meaning |
|---|---|
| `width`, `depth`, `cellSize` | Map size in cells, and cell size in units. Cell (x, z) is centred on `x * cellSize, z * cellSize` |
| `grid.solid` | 0 open, 1 outside the walkable area, 2 blocked by an object. Read as `grid.solid[z][x]` |
| `grid.tile` | 0 to 3 pick from the theme's ground textures, 9 is liquid |
| `grid.height`, `heightHigh`, `ramp` | Floor height, top of a ramp, and its direction (see `data/world.json`) |
| `entities` | Exits, people, foes, chests, puzzles and so on, in cells |
| `props`, `scatter` | Placed scenery, and how plants were spread |
| `colliders` | Round obstacles in world units |
| `liquidY` | Height of the liquid surface |

Entity settings use short names: `to` and `sp` are the map and spawn point of an exit, `need` is the story flag that must be set, `unless` removes the entity once a flag is set, `n` is a person, `t` a monster or puzzle type, `lv` a level, `w` and `d` a size in cells.

## Data and story

Numbers were read from the running game, not typed by hand. Each file explains its own fields where needed.

- `data/progression.json`: difficulty, XP per level, hero stats for every level, objectives
- `data/puzzles.json`: rules for each difficulty, layouts, and the mirror puzzle solutions
- `story/dialogue.json`: what each person says at each point in the story
- `config/touch.json`: button sizes and positions in pixels for a portrait phone, a tablet and a wide phone

Boss and monster behaviour is code, not data: `source/web/js/bosses.js` and `actors.js`.

## Audio

Music is 32 kHz stereo and effects are 44.1 kHz mono. `audio/sfx/index.json` lists lengths and peak levels. A `gain` value means the file was stored louder than the game plays it; multiply by it to match.
