# RedisVision — Plan de Implementación para Claude Code

## Resumen

Clon open-source de RedisInsight construido con **Tauri 2** (Rust backend) + **React + TypeScript** (frontend). App nativa multiplataforma (macOS, Windows, Linux), gratis y ligera.

## Stack Técnico

- **Framework:** Tauri 2 (v2.x stable)
- **Frontend:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS 4 + JetBrains Mono font
- **Backend (Rust):** `redis` crate (async, tokio) para conexiones reales
- **State management:** Zustand
- **Routing:** React Router (para las 4 vistas principales)
- **Build:** `pnpm` como package manager

## Estructura del Proyecto

```
redis-vision/
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs
│   │   ├── commands/          # Tauri commands (invocables desde el frontend)
│   │   │   ├── mod.rs
│   │   │   ├── connection.rs  # connect, disconnect, test_connection, list_connections
│   │   │   ├── keys.rs        # scan_keys, get_key, set_key, delete_key, rename_key
│   │   │   ├── cli.rs         # execute_command (raw Redis command)
│   │   │   └── monitor.rs     # get_info, get_slowlog, subscribe_monitor
│   │   ├── state.rs           # AppState con pool de conexiones Redis
│   │   └── models.rs          # Structs serializables: ConnectionConfig, KeyInfo, KeyValue, etc.
│   └── icons/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── Layout/
│   │   │   ├── TopBar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Layout.tsx
│   │   ├── Browser/
│   │   │   ├── KeyList.tsx         # Panel izquierdo con lista de keys
│   │   │   ├── KeyFilter.tsx       # Filtros por tipo + búsqueda
│   │   │   ├── KeyViewer.tsx       # Panel derecho — router por tipo
│   │   │   ├── viewers/
│   │   │   │   ├── StringViewer.tsx
│   │   │   │   ├── HashViewer.tsx
│   │   │   │   ├── ListViewer.tsx
│   │   │   │   ├── SetViewer.tsx
│   │   │   │   ├── ZSetViewer.tsx
│   │   │   │   ├── StreamViewer.tsx
│   │   │   │   └── JsonViewer.tsx
│   │   │   └── KeyActions.tsx      # Botones: edit, copy, delete, TTL
│   │   ├── CLI/
│   │   │   ├── Terminal.tsx         # Terminal interactiva
│   │   │   └── CommandHistory.tsx
│   │   ├── Monitor/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── MetricChart.tsx      # Gráfica SVG reutilizable
│   │   │   ├── StatsCards.tsx
│   │   │   └── SlowLog.tsx
│   │   └── Connections/
│   │       ├── ConnectionList.tsx
│   │       ├── ConnectionCard.tsx
│   │       └── ConnectionModal.tsx  # Modal para add/edit conexión
│   ├── stores/
│   │   ├── connectionStore.ts       # Zustand: conexiones activas, conexión seleccionada
│   │   ├── browserStore.ts          # Zustand: keys, filtros, key seleccionada
│   │   └── cliStore.ts              # Zustand: historial CLI
│   ├── hooks/
│   │   ├── useRedisCommand.ts       # Hook para invocar Tauri commands
│   │   └── useMetrics.ts            # Hook para polling de métricas
│   ├── lib/
│   │   ├── tauri.ts                 # Wrapper sobre invoke() de Tauri
│   │   └── formatters.ts            # fmtBytes, fmtTTL, etc.
│   └── styles/
│       └── globals.css
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── PLAN.md                          # Este archivo
├── CLAUDE.md                        # Instrucciones para Claude Code
└── README.md
```

## Fase 1: Scaffold del Proyecto

1. Inicializar proyecto Tauri 2 con template React + TypeScript + Vite:
   ```bash
   pnpm create tauri-app redis-vision --template react-ts
   ```
2. Instalar dependencias frontend:
   ```bash
   pnpm add zustand react-router-dom
   pnpm add -D tailwindcss @tailwindcss/vite
   ```
3. Agregar dependencias Rust en `Cargo.toml`:
   ```toml
   [dependencies]
   redis = { version = "0.27", features = ["tokio-comp", "json"] }
   tokio = { version = "1", features = ["full"] }
   serde = { version = "1", features = ["derive"] }
   serde_json = "1"
   tauri = { version = "2", features = [] }
   tauri-plugin-store = "2"  # Para persistir conexiones guardadas
   ```
4. Configurar Tailwind con `@tailwindcss/vite` en `vite.config.ts`
5. Configurar fuente JetBrains Mono (self-hosted o via fontsource)

## Fase 2: Backend Rust — Conexiones Redis

### `src-tauri/src/models.rs`
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionConfig {
    pub id: String,           // UUID
    pub name: String,
    pub host: String,
    pub port: u16,
    pub password: Option<String>,
    pub db: u8,
    pub tls: bool,
    pub ssh_tunnel: Option<SshConfig>,  // Futuro
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyInfo {
    pub key: String,
    pub key_type: String,     // string, hash, list, set, zset, stream, ReJSON-RL
    pub ttl: i64,             // -1 = sin expiry, -2 = no existe
    pub size: u64,            // MEMORY USAGE
    pub encoding: String,     // OBJECT ENCODING
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "data")]
pub enum KeyValue {
    String(String),
    Hash(Vec<(String, String)>),
    List(Vec<String>),
    Set(Vec<String>),
    ZSet(Vec<(String, f64)>),
    Stream(Vec<StreamEntry>),
    Json(String),
}
```

### `src-tauri/src/state.rs`
- `AppState` con `HashMap<String, redis::Client>` para múltiples conexiones
- Wrapped en `Arc<Mutex<>>` para acceso thread-safe desde Tauri commands
- Persistencia de configs de conexión con `tauri-plugin-store`

### `src-tauri/src/commands/connection.rs`
- `test_connection(config) -> Result<ServerInfo, String>` — testea conexión y retorna INFO
- `connect(config) -> Result<String, String>` — conecta y guarda en AppState
- `disconnect(connection_id) -> Result<(), String>`
- `list_connections() -> Vec<ConnectionConfig>` — lista guardadas

### `src-tauri/src/commands/keys.rs`
- `scan_keys(conn_id, pattern, count, cursor, type_filter) -> ScanResult` — usa SCAN (nunca KEYS)
- `get_key_info(conn_id, key) -> KeyInfo` — TYPE + TTL + MEMORY USAGE + OBJECT ENCODING
- `get_key_value(conn_id, key) -> KeyValue` — GET/HGETALL/LRANGE/SMEMBERS/ZRANGE/XRANGE según tipo
- `set_key_value(conn_id, key, value, ttl) -> Result`
- `delete_keys(conn_id, keys: Vec<String>) -> u64`
- `rename_key(conn_id, old, new) -> Result`
- `set_ttl(conn_id, key, ttl) -> Result`

### `src-tauri/src/commands/cli.rs`
- `execute_command(conn_id, raw_command: String) -> String` — ejecuta comando Redis raw y formatea respuesta

### `src-tauri/src/commands/monitor.rs`
- `get_server_info(conn_id) -> ServerInfo` — parsea output de INFO
- `get_slowlog(conn_id, count) -> Vec<SlowLogEntry>`
- (Futuro) `subscribe_monitor(conn_id)` — Tauri events para MONITOR en tiempo real

## Fase 3: Frontend — Componentes

### Layout
- **TopBar:** Logo, conexión activa (nombre + host:port + indicador verde/rojo), selector de DB
- **Sidebar:** 4 iconos (Browser, CLI, Monitor, Connections), estilo icon-only como RedisInsight
- Theme: dark-only inicialmente, colores del prototipo (fondo #010409, bordes #1a2332, acento #f97316)

### Browser View
- **KeyList:** Usa SCAN paginado, virtual scrolling para performance (usar `@tanstack/react-virtual`)
- **KeyFilter:** Badges por tipo con colores del prototipo, input de búsqueda con debounce 300ms
- **KeyViewer:** Renderizado específico por tipo (copiar lógica del prototipo JSX)
- **KeyActions:** Edit inline para strings, add/remove fields para hashes, etc.

### CLI View
- Terminal con prompt `host:port[db]>`, historial con flechas, autocompletado básico de comandos
- Syntax highlighting básico en output (OK verde, errores rojo, integers violeta)

### Monitor View
- Polling cada 2s de `INFO` parseado
- 4 gráficas SVG: ops/sec, memoria, clientes, hit rate (reusar lógica de `MiniChart` del prototipo)
- Cards de stats y tabla de slow log

### Connections View
- Lista de conexiones guardadas con status
- Modal para agregar/editar con test de conexión
- Persistencia via `tauri-plugin-store`

## Fase 4: Features Avanzados (post-MVP)

- [ ] SSH Tunnel support
- [ ] TLS/SSL connections
- [ ] Import/Export de datos (RDB, JSON)
- [ ] Redis Cluster support
- [ ] Pub/Sub viewer
- [ ] MONITOR real-time stream
- [ ] Key tree view (agrupado por prefijo con `:`)
- [ ] Bulk operations (delete by pattern, export selection)
- [ ] Light theme toggle
- [ ] Redis Sentinel support
- [ ] Command autocomplete con documentación inline

## Notas para Claude Code

- Usar `SCAN` SIEMPRE, nunca `KEYS` en producción
- El prototipo JSX en `/mnt/user-data/outputs/redis-vision.jsx` tiene toda la UI de referencia
- Mantener el mismo color scheme y estética del prototipo
- Errores de conexión Redis deben ser manejados gracefully con mensajes claros al usuario
- Todas las operaciones Redis son async via tokio
- El frontend invoca al backend via `invoke()` de Tauri, nunca conexión directa a Redis

## CLAUDE.md sugerido

```markdown
# RedisVision

## Qué es
Clon de RedisInsight — GUI para Redis, construido con Tauri 2 + React + TypeScript.

## Cómo correr
pnpm install
pnpm tauri dev

## Convenciones
- Rust: snake_case, Tauri commands con #[tauri::command]
- TypeScript: camelCase, componentes funcionales con hooks
- Estilos: Tailwind CSS utility classes, theme dark
- State: Zustand stores en src/stores/

## Estructura
Ver PLAN.md para la estructura completa del proyecto y las fases de implementación.
```
