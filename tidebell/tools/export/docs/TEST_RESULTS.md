# Test results, version 1.4

All tests ran on a Linux server without a graphics card. **Nothing here was measured on a phone, a tablet or a physical controller.**

## The game (web and Android source)

| Test | Result |
|---|---|
| Whole story from new game to credits, normal ending | Passed |
| Whole story with all 12 Echo Shells, true ending | Passed |
| All 12 maps load and every place, chest and quest item can be reached | Passed, 381 objects, 0 problems |
| All puzzles solved by an automatic player on Easy, Normal and Hard | Passed |
| 5 minor bosses, automatic player, 4 fights each | Easy 20 of 20 won, Normal 20 of 20, Hard 19 of 20 |
| Final boss | Beaten in both story runs |
| Controller buttons, sticks, remapping, button names (simulated input) | Passed |
| Touch controls: sizes, no overlap, stick and buttons (simulated touch) | Passed |
| Menus, saving, loading, settings, cheats | Passed |
| All 6 character styles load and can be swapped | Passed |
| Repeated tours of every map | No stuck states; 52 textures each time, and memory rose and fell instead of growing steadily |
| The formatted source in this export: controller, map and Hard puzzle tests | Passed |
| Android APK | Built and signature checked. Not installed on a device |

### Performance

| Measure | Value |
|---|---|
| Game logic per frame | 0.04 to 0.22 ms on average. The budget at 60 FPS is 16.7 ms |
| Draw calls per map | 16 to 95 |
| Triangles per map | 7,000 to 91,000 |
| Game size | 90 MB (target: under 1.2 GB) |
| Frame rate on real devices | **Not measured** |

These numbers are light for a mid-range phone, but 60 FPS is a target until someone checks it on a device. Settings has an FPS counter for this.

## This export

| Test | Result |
|---|---|
| 170 GLB files in the official Khronos glTF Validator | 0 errors |
| Godot 4.6.3 import of the starter project | No import errors |
| Godot starter: 12 maps load, walking, jumping, 3 weapons, talking, exits, simulated controller | Passed |
| Godot sheets: 34 sheets, 968 direction clips | None missing |
| Godot drawing with the Mobile renderer | All 12 maps drew, on a software renderer |
| Music loops compared with the game's own MP3 | One track checked, 0.9998 match |
| Ivo's sheets: frames cut off at the cell edge | 0 |
| Unity, Unreal, Blender and other tools | **Not tested** |
| Godot Android export | **Not tested** |
