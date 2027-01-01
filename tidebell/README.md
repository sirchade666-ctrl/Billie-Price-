# Tidebell: The Unrung King

An original action RPG: pre-rendered 2D characters in a real-time 3D world. Plays in a browser or as an Android app.

## Play
- Android: install `tidebell.apk` (Android 7 or newer).
- Browser: serve `web/` over HTTP (`npx http-server web`) and open it.

## Controls
| Action | Controller (Xbox names) | Keyboard |
|---|---|---|
| Move | Left stick / D-pad | WASD / arrows |
| Jump | X | K / Space |
| Special ability | Y | L |
| Interact, back | B | E |
| Attack, confirm | A | J / Enter |
| Previous / next tool | LB / RB | Q / R |
| Dodge | RT | Shift |
| Quick heal | LT | H |
| Pause / resume | Start | Esc |
| Character menu | View | Tab |

Touch controls appear when the screen is touched. Controller buttons can be remapped in Settings.

## Layout
- `web/` the game. `js/data.js` holds balance and story text, `js/maps.js` the 12 maps.
- `forge/`, `tools/` (`textures.py`, `vista.py` for skies and carvings) generate sprites, textures and music from code.
- `android/` the WebView app, with a controller bridge (`build.sh` makes a signed APK).
- `test/` automated checks (need Playwright): `reach`, `puzzles`, `maps`, `solve <difficulty>`, `bosses <difficulty>`, `story [shells]`, `pad`, `touch`, `menus`, `soak`, `shots` (screenshots for art review).

Fonts: Marcellus and Alegreya Sans (SIL Open Font License). Rendering: three.js (MIT).
