# Cinder City assets

The attached owner reference supplies visual direction only: burning skyscrapers, orange backlighting, broken elevated roads and a dense metropolitan skyline inspired by Crisis City from Sonic the Hedgehog (2006). Reference screenshots, level geometry and commercial soundtrack recordings are not shipped.

- `public/levels/zone4_act1_art.js`: original procedural canvas artwork authored for this project. Buildings, road materials, flame atlas, smoke, embers, supports and signage are generated from its source. Cached canvas images are runtime derivatives of that original code. No external bitmap downloads are required.
- `cinder_city.wav`: original 160 BPM, 16-bar, 24-second stereo composition, synthesized deterministically by `scripts/compose-zone4-music.js`. Its notes, arrangement and synthesized instruments were authored for this act. Rebuild with `npm run build:zone4-music`.
- Scar, common objects, enemies, rescued animals and the existing `heat_warning.wav` cue retain the project's established shared assets and provenance. No source sprite atlas was modified.

The new artwork and music are supplied under this repository's ISC license. Fire settings in `zone4_act1.js` are provisional playtest values pending Owner tuning.
