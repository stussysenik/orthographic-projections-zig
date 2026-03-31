# Progress

## 2026-03-31

### Hypertime Log

- 19:18 Europe/Prague: empty workspace detected
- 19:22 Europe/Prague: React + Vite project scaffolded
- 19:23 Europe/Prague: Three.js / R3F / Drei installed
- 19:35 Europe/Prague: first orthographic prototype implemented
- 19:41 Europe/Prague: Zig WASM helper corrected to emit a browser-loadable `.wasm` module
- 19:44 Europe/Prague: build and lint passing
- 19:50 Europe/Prague: local demo OBJ and STL samples added
- 19:56 Europe/Prague: reference bundle inspected more directly

### Actual status

- The result is an orthographic prototype.
- It is not close enough to the reference visualizer in layout, styling, or interaction.
- Reverse-inspection was partial and too shallow for a faithful recreation.
- The current repo should be treated as a starting point, not as a completed reproduction.

### Working pieces

- Fixed orthographic panels render correctly.
- Mesh import works for the supported mesh formats.
- Build pipeline works for TypeScript, Zig/WASM, Common Lisp, and Julia helpers.
- Local demo assets are included.

### Known gaps

- Reference parity is not achieved.
- UI visual language is materially different.
- No hidden-line removal or drawing export.
- No native CAD import pipeline.

### Immediate next step

- Rebuild the UI and scene composition to match the reference first, then re-apply CAD-oriented restrictions carefully.
