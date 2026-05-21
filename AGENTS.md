# RedisVision Agent Notes

## Project Shape
- Desktop app: Tauri 2 backend in `src-tauri/` plus React 19/Vite 7/TypeScript frontend in `src/`.
- Frontend entrypoint is `src/main.tsx` -> `src/App.tsx` -> `src/components/Layout/Layout.tsx`; the app starts on the `connections` view.
- Rust backend entrypoint is `src-tauri/src/lib.rs`; every new Tauri command must be exported from `src-tauri/src/commands/mod.rs`, added to `tauri::generate_handler!`, and wrapped in `src/lib/tauri.ts` for frontend use.
- Redis connections are process-local async `MultiplexedConnection`s in `state::AppState`; saved connection configs are persisted by `tauri-plugin-store` to `connections.json`.
- Treat `PLAN.md` as supplementary only; it contains stale references such as React 18, `tailwind.config.ts`, and `CLAUDE.md`.

## Commands
- Install with `pnpm install`.
- Desktop dev loop: `pnpm tauri dev`; Tauri starts Vite through `src-tauri/tauri.conf.json`.
- Browser-only frontend: `pnpm dev`; Redis/Tauri features that call native commands may not work there.
- Frontend verification: `pnpm build` runs `tsc && vite build`; there are no repo test, lint, or formatter scripts in `package.json`.
- Rust verification from `src-tauri/`: `cargo check`; use `cargo test` only if adding Rust tests.
- Linux AppImage packaging uses `NO_STRIP=1`: `pnpm build:executable` or `pnpm build:linux:appimage`.

## Runtime Quirks
- Vite is fixed to port `1420` with `strictPort: true`; `TAURI_DEV_HOST` also controls HMR host/port `1421`.
- `src-tauri/src/lib.rs` sets `WEBKIT_DISABLE_COMPOSITING_MODE=1` and `WEBKIT_DISABLE_DMABUF_RENDERER=1` on Linux to avoid blank WebKitGTK surfaces.
- `src-tauri/capabilities/default.json` currently grants only `core:default` and `opener:default`; add plugin permissions there when adding new Tauri plugins.

## Redis/Backend Rules
- Use Redis `SCAN` for key discovery; do not introduce production `KEYS` usage. Existing scan logic is in `src-tauri/src/commands/keys.rs`.
- Frontend code should talk to Redis only through Tauri `invoke` wrappers in `src/lib/tauri.ts`, not through direct Redis clients.
- Rust command names are snake_case and frontend wrapper names are camelCase; keep TypeScript request keys aligned with Tauri's camelCase-to-snake_case command arguments.
- The integrated CLI in `src-tauri/src/commands/cli.rs` uses `split_whitespace()`, so quoted Redis command arguments are not preserved.
- `ConnectionConfig.tls` exists in shared models but the current Rust connection builder uses TCP only; do not assume TLS works without implementing it.

## UI Conventions
- The visual reference is the root `redis-vision.jsx` prototype; preserve its dark RedisInsight-like style when changing UI.
- Global styling imports Tailwind CSS 4 and JetBrains Mono in `src/styles/globals.css`, but many components also use inline styles.
- Zustand stores live in `src/stores/`; connection state is the source for active connection and connected/disconnected UI.
