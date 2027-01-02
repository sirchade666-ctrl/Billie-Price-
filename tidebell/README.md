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
- `test/` automated checks (need Playwright): `reach`, `fall <ledge|drop|edge|fuzz|recover|barrier|border|prop>` and `fallkeys` (floor collision), `puzzles`, `maps`, `solve <difficulty>`, `bosses <difficulty>`, `story [shells]`, `pad`, `touch`, `menus`, `soak`, `shots` (screenshots for art review).

Fonts: Marcellus and Alegreya Sans (SIL Open Font License). Rendering: three.js (MIT).

## Character styles (1.2)

The hero, townsfolk, monsters and bosses are drawn in five styles: Painted (default), Storybook, Inked, Weathered and Gilded. Each also gives Ivo a different outfit. Switch from the title screen or Settings.

- Styles and regional creature details: `forge/styles.js`
- Render one style: `STYLE=inked node tools/forge.js all` (writes `web/assets/spr/inked/`)
- Compare styles: `node tools/styles.js out.png p:ivo hero_sword kilnwarden`
- Checks: `node test/looks.js`, and `node test/cast.js outdir` for boss arena pictures

### Refined style (1.3 to 1.4)

The default since 1.4: natural proportions, sculpted anatomy, layered clothing and soft shading for the whole cast. Models are in `forge/refined.js` (Ivo, Snipclaw), `refpeople.js`, `refmonsters.js` and `refbosses.js`. Poses, frame counts, hit areas and sheet sizes match the five earlier styles, whose sheets are untouched and still selectable under Character style.
