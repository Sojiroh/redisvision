# RedisVision

RedisVision es una aplicacion desktop para explorar, consultar y monitorear instancias Redis desde una interfaz nativa, ligera y moderna. Esta construida con Tauri 2, React, TypeScript y Rust.

El objetivo del proyecto es ofrecer una alternativa simple y open-source inspirada en RedisInsight, enfocada en velocidad, claridad visual y una experiencia local sin depender de servicios externos.

## Caracteristicas

- Gestion de conexiones Redis locales o remotas.
- Explorador de keys con busqueda, filtros y visualizacion por tipo.
- Soporte para valores String, Hash, List, Set, Sorted Set, Stream y JSON.
- CLI integrada para ejecutar comandos Redis directamente.
- Panel de monitoreo con informacion del servidor y slowlog.
- Aplicacion nativa multiplataforma gracias a Tauri.
- Frontend rapido con React, Vite, Tailwind CSS y Zustand.
- Backend Rust para comandos Redis reales y manejo de estado nativo.

## Stack

| Capa | Tecnologia |
| --- | --- |
| Desktop | Tauri 2 |
| Backend | Rust, Tokio, redis crate |
| Frontend | React, TypeScript, Vite |
| Estado | Zustand |
| Estilos | Tailwind CSS 4, JetBrains Mono |
| Package manager | pnpm |

## Requisitos

Antes de correr el proyecto necesitas tener instalado:

- Node.js
- pnpm
- Rust y Cargo
- Dependencias del sistema requeridas por Tauri para tu plataforma
- Una instancia Redis para probar conexiones

Para levantar Redis local rapidamente con Docker:

```bash
docker run --name redis-vision-dev -p 6379:6379 -d redis:7
```

## Instalacion

```bash
pnpm install
```

## Desarrollo

Para abrir la aplicacion nativa en modo desarrollo:

```bash
pnpm tauri dev
```

Tauri levantara Vite automaticamente usando la configuracion de `src-tauri/tauri.conf.json`.

Si solo quieres revisar el frontend en navegador:

```bash
pnpm dev
```

Ten en cuenta que algunas funciones dependen de los comandos nativos de Tauri y pueden no funcionar fuera de la app desktop.

## Build

Para generar el ejecutable portable AppImage en Linux:

```bash
pnpm build:executable
```

El archivo generado queda en:

```text
src-tauri/target/release/bundle/appimage/redis-vision_0.1.0_amd64.AppImage
```

Para ejecutarlo:

```bash
chmod +x src-tauri/target/release/bundle/appimage/redis-vision_0.1.0_amd64.AppImage
./src-tauri/target/release/bundle/appimage/redis-vision_0.1.0_amd64.AppImage
```

El script usa `NO_STRIP=1` porque algunas distribuciones Linux modernas generan librerias con secciones ELF que la version actual de `linuxdeploy` no puede procesar al hacer `strip`.

Para generar todos los paquetes Linux soportados:

```bash
pnpm build:linux
```

Esto genera `deb`, `rpm` y `AppImage` en:

```text
src-tauri/target/release/bundle/
```

Tambien hay scripts por formato:

```bash
pnpm build:linux:deb
pnpm build:linux:rpm
pnpm build:linux:appimage
```

Para Windows y macOS, ejecuta estos comandos desde el sistema operativo correspondiente:

```bash
pnpm build:windows
pnpm build:macos
```

Tauri puede compilar la app en modo release para la plataforma actual con:

```bash
pnpm build:desktop
```

Nota: no es realista generar instaladores nativos confiables para Linux, Windows y macOS desde una sola maquina local. Para publicar multiplataforma, lo recomendable es usar CI con runners separados para Linux, Windows y macOS.

Para compilar solo el binario release sin empaquetar:

```bash
pnpm tauri build --no-bundle
```

El binario queda en:

```text
src-tauri/target/release/redis-vision
```

## Configuracion de conexion

Para una instancia Redis local por defecto:

```text
Host: 127.0.0.1
Port: 6379
DB: 0
TLS: false
```

## Estructura del proyecto

```text
redis-vision/
|-- src/                    # Frontend React
|   |-- components/         # Vistas y componentes de UI
|   |-- lib/                # Wrappers y utilidades
|   |-- stores/             # Estado global con Zustand
|   `-- styles/             # Estilos globales
|-- src-tauri/              # Aplicacion Tauri y backend Rust
|   |-- src/
|   |   |-- commands/       # Comandos invocados desde el frontend
|   |   |-- models.rs       # Modelos serializables
|   |   `-- state.rs        # Estado de conexiones Redis
|   `-- tauri.conf.json     # Configuracion de Tauri
|-- PLAN.md                 # Plan tecnico del proyecto
|-- package.json
`-- README.md
```

## Scripts utiles

```bash
pnpm dev                 # Levanta Vite
pnpm tauri dev           # Corre la app desktop en desarrollo
pnpm build               # Compila el frontend
pnpm build:executable    # Genera AppImage Linux
pnpm build:linux         # Genera deb, rpm y AppImage
pnpm build:windows       # Genera instaladores Windows desde Windows
pnpm build:macos         # Genera app y dmg desde macOS
pnpm tauri build         # Build Tauri completo segun configuracion
```

## Estado

RedisVision esta en desarrollo activo. La base del proyecto ya incluye el scaffold Tauri + React, comandos Rust para Redis, vistas principales y empaquetado local.
