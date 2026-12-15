# Rupterya — VFX Effects

This is the project's canonical source asset directory. Read this file before creating or changing any character, monster, boss or ability effects.

## Original library (private)
The owner supplied three archives: Effect and FX Pixel All Free, Effect and FX Pixel Part 10 Free, RPG Effect All Free. The full project-relative bundle is named **Rupterya-VFX-Effects.zip**, saved in the owner's ChatGPT Library under **Rupterya / VFX Effects**. It contains 444 PNG spritesheets, 38 GIF previews, and a per-file manifest (including dimensions, checksums, source and duplicate indicators).

Place the downloaded ZIP anywhere locally and run from the repository root:
```sh
python "src/web/assets/VFX Effects/import-assets.py" "/path/to/Rupterya-VFX-Effects.zip"
```
This hydrates `originals/` and `manifest.json` inside THIS directory. Original files are deliberately not tracked in this public repository because their redistribution licenses have not been verified. Never invent missing assets or claim the original library is installed unless those paths exist. Ask the owner for the ZIP if the library cannot be accessed. Do not commit or publish the full archive, original sheets or preview GIFs, or copy them to dist/public. Only selected, licensed and optimized assets may be bundled in the game.

## Existing runtime
Latest release uses `src/web/class-vfx/{swirl,burst,flame}.png`, `class-fx.js`, `casters.cjs`, `class-test.cjs`, and `motion.cjs`. The deployment source in Vercel may be newer than the GitHub branch: inspect the latest READY production/preview before changing gameplay. Preserve existing build stages and multiplayer fixes.
- swirl: Effect and FX Pixel All Free / Free / Part 1 / 03.png (8 compact frames)
- burst: RPG Effect All Free / Free / Part 16 / 766.png (8 compact frames)
- flame: Effect and FX Pixel All Free / Free / Part 10 / 464.png (6 compact frames)

## Rules for AI contributors
- Reuse existing spritesheets first; inspect the PNG and preview GIF, identify cell size, sequence, pivot, direction, impact and timing. Use nearest-neighbor scaling, no deformation.
- Pyromancer (pyro) is fire; Arcane Mage (mage) is arcane (Skeleton Mage remains a skin); Dwarf Warrior (dwarf) and Viking (viking) are separate classes.
- Keep server authoritative over damage, cooldown, mana and movement. Visuals must be replicated for other players; limit particles, cache textures, and load only the sheets in use.
- Keep assets in this directory, and copy only selected optimized files into the runtime build. Do not load the whole library into the browser.
