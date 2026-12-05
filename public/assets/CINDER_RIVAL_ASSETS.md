# Cinder Rival — Zone 4 Act 3

The owner supplied `pixil-frame-0.png` for this boss. Its untouched bytes are preserved in `cinder_rival_source.png`, including the credit panel reading “RIPPED BY SILLYBILLYALT” and the sheet's editing credit. This is supplied sprite artwork, not original project art. The full source remains available for provenance; only selected character poses enter gameplay.

`npm run build:cinder-rival-atlas` extracts 16 idle, preparation, running, speed, ball and hurt poses. The manifest records the original SHA-256, source rectangles, atlas rectangles, exact RGB background key and transparent crop hashes. Only the flat background is removed; body colors and outlines are unchanged. The 1024×64 atlas is drawn directly in the owner's requested flat Genesis style, with nearest-neighbor sampling. No projected or cel sprite derivative is used. Tests compare every packed pixel independently against the source.

The act's burning expressways, supported rooftop routes, turquoise glass, rainbow water gardens and waterfront duel plaza are original canvas scenery inspired by the owner's Crisis City direction. They reuse the shared ring, spring, checkpoint, badnik, capsule and rescued-animal art. Two small cached skyline canvases and a maximum of six rival trail samples keep rendering bounded. Attack markers use gameplay time, so pause freezes the cue and the attack together.

`npm run build:cinder-rival-music` creates an original 176 BPM loop using FM-like lead tones, glass bells, a driving bass ostinato and synthesized percussion. It contains no ripped Crisis City audio. The project uses **Cinder Rival** as this encounter's name.
