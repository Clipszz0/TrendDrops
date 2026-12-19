# Production brief: cinematic painted 3D toon short (revised)

Revised from a template the user found online. The wording here is rewritten for this project.

## Goal
Code-only cinematic short, 9:16, 1080x1920, 30 fps, 30-45 s. Topic: escaping a sunken car.

## Rules
- Real 3D with moving cameras.
- No AI-generated media, stock footage, downloaded models or textures, or existing IP.
- Inspect every frame before sharing.

## Stack
- Three.js rendered in headless Chrome (Playwright), PNG frames, ffmpeg for MP4.
- Deterministic `renderAt(t)`: seeded randomness, no clocks.
- Shared factories for characters, props and materials.
- Separate background, subject and FX passes; each scene renders independently.

## Look
- `MeshToonMaterial` with a 3-step ramp and hard shadows.
- Plum shadows on warm skin, steel blue in cold scenes. Never grey or black.
- Inverted-hull outlines on smooth normals: thick silhouettes, thin details, none on distant background.
- Canvas-painted textures: brush strokes, folds, grain, muscle, dirt.
- Color script: golden hour (orange/violet), night (deep blue, warm windows), danger (oxblood), cold (white, steel blue).
- Subject sharp; background soft; dust motes, light shafts, light bloom, grain.

## Characters
- Stylized adults with readable eyes, brows and hands.
- Painted face textures for neutral, shock, strain, smile and rage, plus blinks.
- One original protagonist with a silhouette that reads at phone size.
- Show a character sheet (front, side, 3/4, four expressions) before animating.

## Camera and editing
- New framing every 1-2 s; never repeat a framing back to back.
- Mix eye close-ups, wides, low angles, top-down, over-the-shoulder and object macros.
- First 2 s: the most impossible image. Each shot bigger, closer or stranger.
- Subject in the central safe area, clear of the bottom 20% and the right edge.
- Impacts: 2-3 frame flash, decaying shake, short hold.

## Animation
- Anticipation, fast strike, follow-through. Ease every key; no linear motion.
- Constant life: breathing, blinking, wind, particles.

## Sound and text
- Narration about 15 characters per second; captions 2-4 words.
- Synthesized SFX synced to cuts.

## Workflow
1. Shot list (time, framing, camera, action, palette), then wait for approval.
2. One hero frame, critiqued and fixed for at least three rounds.
3. Build and animate the remaining scenes.
4. Contact sheet every 0.5 s; fix weak frames.
5. Render MP4 with audio.

## Reject if
- Default Three.js look, flat untextured shapes, uniform outlines.
- Static camera or faces, empty background.
- Clipping, floating or popping geometry.
