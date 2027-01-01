# Unity, Unreal and other engines

These steps follow each engine's normal import path. Only Godot was tested with these files; see `TEST_RESULTS.md`.

Coordinates in every file: x right, y up, z toward the camera, 1 unit = 1 metre, one map cell = 2 units. glTF importers convert the axes for you. If you read the JSON yourself in Unity, use `(x, y, -z)`. In Unreal, use `(-z, x, y) * 100`.

## Unity

- **GLB:** install the glTFast package (`com.unity.cloud.gltfast`), then drop in `maps/glb` and `models`.
- **Sprites:** set each sheet to Sprite Mode *Multiple* and slice by cell size (`cell` in `sprites/animations.json`). Put the pivot at x 0.5, y `1 - footLine`. Pixels Per Unit is `cell / worldSize`. The largest sheets need Max Size 4096.
- **Clips:** frame number = `direction * framesPerDirection + clip.first + frame`. Cells run left to right, top to bottom.
- **Audio:** use the WAV files for effects, and the OGG files with Loop on for music.
- **Input:** the button names in `config/controller.json` match the Input System's Gamepad layout.
- **Fonts:** Unity needs TTF. Both fonts are free on Google Fonts.

## Unreal

- **GLB:** the built-in Interchange importer reads GLB. Import maps with *Import Scene* to keep the object names and positions.
- **Sprites:** turn on Paper2D and use *Extract Sprites* in grid mode with the `cell` size, or read `sprites/atlas`.
- **Audio:** import the WAV files, and tick Looping on the music.
- **Data:** the JSON can be read with the Json Utilities module. Data Tables need rows, so convert the lists you want.

## Anything else

- three.js, Babylon.js, Bevy, Defold, Blender and most tools open GLB directly.
- Phaser, PixiJS and similar tools read `sprites/atlas/*.json`. The frame tags follow the Aseprite layout.
- No 3D support? The sheets, JSON grids and audio do not depend on the models.

## Drawing the characters like the game does

The camera looks down by 0.7 radians (40 degrees), field of view 36 degrees, 21.5 units from the hero. Sprites stand upright and turn to the camera around the vertical axis only. They are stretched by `1 / cos(0.7)` in height so they do not look squashed from above. Draw them unlit, with alpha test at about 0.5.
