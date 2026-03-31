# orthographic-projections-zig

Prototype web app for viewing a mesh in fixed orthographic panels.

## Current state

This repository contains an initial prototype, not a faithful reconstruction of the reference visualizer.

What is implemented:

- React + Vite frontend
- Three.js / React Three Fiber rendering
- Fixed `front`, `top`, and `right` orthographic views
- First-angle / third-angle sheet layout switching
- Mesh import for `glb`, embedded `gltf`, `obj`, `stl`, and `ply`
- Zig/WASM projection-envelope helper
- Common Lisp generator for the sheet-layout JSON
- Julia helper for point-cloud / PCA analysis

What is not implemented yet:

- Close visual parity with the reference site
- The original geometry-selector interaction model
- Hidden-line removal
- STEP / IGES / native CAD solid import
- Section views, dimensions, or drawing export

## Run

```bash
npm install
npm run dev
```

## Verify

```bash
npm run lint
npm run build
```

## Demo inputs

- `Demo OBJ` loads [public/samples/stepped-block.obj](/Users/s3nik/Desktop/orthographic-projections-zig/public/samples/stepped-block.obj)
- `Demo STL` loads [public/samples/wedge-bracket.stl](/Users/s3nik/Desktop/orthographic-projections-zig/public/samples/wedge-bracket.stl)

## Notes

The current implementation deliberately disables free rotation in the orthographic panels. The mismatch versus the reference is known and documented in [PROGRESS.md](/Users/s3nik/Desktop/orthographic-projections-zig/PROGRESS.md).
