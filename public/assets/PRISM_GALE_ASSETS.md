# Prism Gale — Cinder City Act 2

The owner's Crisis City screenshot informs the pursuing fire tornado, broken elevated roads and metropolitan silhouette. The existing Hydrocity/Sandopolis blueprint informs supported architecture, connected route tiers, momentum and lower recovery routes. Reference images and commercial music are not shipped as level backgrounds or soundtrack.

- `public/levels/zone4_act2_art.js`: original flat pixel architecture, aquarium windows, planted terraces, rainbow glass trim, waterfront skyline, water curtain, tiled roads, fire, flying masonry/signs and animated fire tornado. Code renders these directly with stepped silhouettes and a limited, bright palette. Two cached skyline canvases are 1024×512 each. This act deliberately selects native sprites rather than the shared volume/cel derivatives, following the owner's explicit 2D Genesis direction.
- `prism_gale.wav`: original 164 BPM, 16-bar stereo FM-style composition with a major-key lead, glass-bell arpeggios, bass and percussion. Rebuild deterministically with `npm run build:prism-gale-music`.
- Scar, rings, monitors, springs, checkpoints, enemies, rescued animals, signpost, title/tally and common sound effects use the established shared source assets and attribution. Original sprite atlases are unchanged.

The original art and music are under this repository's ISC license. Existing supplied Sonic sprites retain their original credits and are not relicensed as original project art.

Chase tuning: 640px initial separation, 2.5 gameplay seconds of checkpoint grace, 5.15px/frame early pursuit, 4.65 through the garden/aqueduct and 5.55 in the climax. Debris warns for 60 gameplay frames before moving. Accepted ordinary damage launches left at 4.8px/frame and up at 4.2px/frame through the shared damage path. The inner funnel uses the shared external-motion hook to rise through scenery, with fatal capture at the visible crown 510px above its base. All timings remain subject to playtesting.
