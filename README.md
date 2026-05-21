# RedisVision

RedisVision is a desktop application for exploring, querying, and monitoring Redis instances from a native, lightweight, and modern interface. It is built with Tauri 2, React, TypeScript, and Rust.

The goal of the project is to provide a simple open-source alternative inspired by RedisInsight, focused on speed, visual clarity, and a fully local experience that does not depend on external services.

## Features

- Manage local or remote Redis connections.
- Browse keys with search, filters, and type-aware visualization.
- Inspect String, Hash, List, Set, Sorted Set, Stream, and JSON values.
- Run Redis commands from the integrated CLI.
- Monitor server information and slowlog entries.
- Native cross-platform desktop shell powered by Tauri.
- Fast frontend built with React, Vite, Tailwind CSS, and Zustand.
- Rust backend for Redis commands and native connection state.

## Stack

| Layer | Technology |
| --- | --- |
| Desktop | Tauri 2 |
| Backend | Rust, Tokio, redis crate |
| Frontend | React, TypeScript, Vite |
| State | Zustand |
| Styling | Tailwind CSS 4, JetBrains Mono |
| Package manager | pnpm |

## Requirements

Before running the project, make sure you have:

- Node.js
- pnpm
- Rust and Cargo
- The system dependencies required by Tauri for your platform
- A Redis instance for testing connections

To start a local Redis instance quickly with Docker:

```bash
docker run --name redis-vision-dev -p 6379:6379 -d redis:7
```

## Installation

```bash
pnpm install
```

## Development

To open the native app in development mode:

```bash
pnpm tauri dev
```

Tauri starts Vite automatically using the configuration in `src-tauri/tauri.conf.json`.

To run only the frontend in a browser:

```bash
pnpm dev
```

Some features depend on native Tauri commands and may not work outside the desktop app.

## Verification

Build the frontend with TypeScript checks:

```bash
pnpm build
```

Check the Rust backend from `src-tauri/`:

```bash
cargo check
```

## Build

To generate a portable Linux AppImage:

```bash
pnpm build:executable
```

The generated file is written to:

```text
src-tauri/target/release/bundle/appimage/redis-vision_0.1.0_amd64.AppImage
```

To run it:

```bash
chmod +x src-tauri/target/release/bundle/appimage/redis-vision_0.1.0_amd64.AppImage
./src-tauri/target/release/bundle/appimage/redis-vision_0.1.0_amd64.AppImage
```

The script uses `NO_STRIP=1` because some modern Linux distributions generate libraries with ELF sections that the current `linuxdeploy` version cannot process while stripping binaries.

To generate all supported Linux packages:

```bash
pnpm build:linux
```

This creates `deb`, `rpm`, and `AppImage` packages in:

```text
src-tauri/target/release/bundle/
```

Format-specific scripts are also available:

```bash
pnpm build:linux:deb
pnpm build:linux:rpm
pnpm build:linux:appimage
```

For Windows and macOS, run these commands from the corresponding operating system:

```bash
pnpm build:windows
pnpm build:macos
```

Tauri can build the app in release mode for the current platform with:

```bash
pnpm build:desktop
```

Reliable native installers for Linux, Windows, and macOS are usually best produced in CI with separate runners for each operating system.

To compile only the release binary without bundling:

```bash
pnpm tauri build --no-bundle
```

The binary is written to:

```text
src-tauri/target/release/redis-vision
```

## Connection Defaults

For a default local Redis instance:

```text
Host: 127.0.0.1
Port: 6379
DB: 0
TLS: false
```

## Project Structure

```text
redis-vision/
|-- src/                    # React frontend
|   |-- components/         # UI views and components
|   |-- lib/                # Tauri wrappers and utilities
|   |-- stores/             # Global Zustand state
|   `-- styles/             # Global styles
|-- src-tauri/              # Tauri app and Rust backend
|   |-- src/
|   |   |-- commands/       # Commands invoked from the frontend
|   |   |-- models.rs       # Serializable models
|   |   `-- state.rs        # Redis connection state
|   `-- tauri.conf.json     # Tauri configuration
|-- PLAN.md                 # Supplemental technical plan
|-- package.json
|-- README.md               # English README
`-- README.md.es            # Spanish README
```

## Useful Scripts

```bash
pnpm dev                 # Start Vite
pnpm tauri dev           # Run the desktop app in development mode
pnpm build               # Type-check and build the frontend
pnpm build:desktop       # Build the Tauri app for the current platform
pnpm build:executable    # Generate a Linux AppImage
pnpm build:linux         # Generate deb, rpm, and AppImage packages
pnpm build:windows       # Generate Windows installers from Windows
pnpm build:macos         # Generate app and dmg packages from macOS
pnpm tauri build         # Full Tauri build using the current configuration
```

## Notes

- Redis key discovery uses `SCAN` rather than production `KEYS` calls.
- Frontend Redis operations go through Tauri invoke wrappers in `src/lib/tauri.ts`.
- Saved connection configs are persisted locally through `tauri-plugin-store`.
- The shared connection model includes a `tls` flag, but the current Rust connection builder uses TCP only.
- The integrated CLI splits commands on whitespace, so quoted Redis arguments are not preserved yet.

## Status

RedisVision is in active development. The current project base includes the Tauri and React scaffold, Rust Redis commands, the main application views, and local packaging scripts.
