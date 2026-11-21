# Reflex test kit

These are original Blender 5.2.3 assets made for Reflex. They do not contain extracted GTA or Euphoria assets.

Open `reflex-test-kit.blend` to edit the asset collections. One Blender unit is one meter. The sedan is approximately 4.4 × 1.8 × 1.53 m. Its four wheels have separate pivots for physics-driven rolling and front-wheel steering. The eight stairs rise 0.18 m per step and run 0.40 m per step, matching the C++ colliders.

Rebuild from the repository root:

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python assets/blender/build_assets.py
/Applications/Blender.app/Contents/MacOS/Blender -b assets/blender/reflex-test-kit.blend --python-exit-code 1 --python assets/blender/verify_assets.py
```

The optional verification command uses the installed `blender-asset-qa` skill at `~/.codex/skills`; set `REFLEX_BLENDER_SKILLS` to another skills root if needed. The build itself only needs Blender.

The builder creates this standalone document in a fresh headless process; it does not change an open Blender session. Standard GLB exports and renderer-ready position/normal/material JSON are in `web/assets/models/`. JSON uses the same evaluated meshes as GLB, converted from Blender Z-up to WebGL Y-up. Materials use solid PBR colors, with UVs available for further texturing. No external texture dependency is required.

See `asset-report.json` for exact per-asset triangle, material, draw call and file-size counts. The sedan is 5,428 triangles, with seven color/material categories (including rubber tires, metal hubs, glazing and lamps); the static props use one or two material batches. The source keeps editable bevels and triangulates evaluated export geometry.

`qa-report.json` records the Blender asset QA results. All seven assets pass, with no errors. The sedan's nine remaining warnings are accepted: one warning about eight duplicated evaluated bevel vertices, and eight reported groups of intentionally concealed contacting trim faces. The duplicate coordinates preserve edge normal boundaries; hidden pillar/grille interfaces do not appear in the render and are a small geometry cost in this low-poly model. The six static structures have no warnings. These assets are not intended for watertight 3D printing.

Material and wire review sheets are included for the sedan and the spaced structural kit. GLB export sizes were checked after export. The running WebGL editor is also tested for mesh loading, dimensions, selection, transforms and actual C++ collision interaction.
