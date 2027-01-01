# Godot

Made for and tested with Godot 4.6.

1. Unzip the export, then in the Project Manager choose **Import** and pick `project.godot`.
2. Wait for the first import. It reads several hundred files.
3. Press Play.

Controls: left stick or D-pad to move, X jump, A attack, Y special, B talk, LB and RB weapon, RT dodge. Keyboard: WASD, K, J, L, E, Q and R, Shift. On a touchscreen, drag on the left half and use the buttons on the right.

## Where things are

- `starter/main.gd` reads `maps/json` for walking, `maps/glb` for the scene, and `config`, `story` and `data` for the rest.
- `starter/sprite.gd` is an 8-direction billboard character. `TideSprite.new().setup("snipclaw")` gives you any sheet.
- SpriteFrames animations are named `clip_direction`, such as `run_2`. Direction 0 faces the camera and 2 faces right.

## Useful to know

- **Another style:** the five alternative sprite folders contain a `.gdignore` file, so Godot skips them. Delete that file to import one, then change `res://sprites/refined/` in the `.tres` files. The layout is identical.
- **Ground:** the GLB has its ground textures baked into one picture per map. For sharper ground, use the four `splatTextures` named in the ground material's extras, with the `_SPLAT` vertex weights, in a shader. Repeat the textures by world position.
- **Plants** use alpha cut-out materials and do not sway. The game adds wind in a shader (`source/web/js/world.js`).
- **Liquid** is a still, plain surface. The game's water shader is in the same file.
- **Collision:** the JSON grid is the exact collision the game uses, including ramps. Godot can also make collision from the mesh: add `-col` to a node name before import.
- **Music:** turn on Loop for each OGG. The files are cut exactly on the loop point.
- **Android:** install the export templates, add an Android preset and export. The project already uses the Mobile renderer, ETC2/ASTC textures, landscape and a 60 FPS cap.
