# HHC HMI Developer Manual

This manual is the end-to-end guide to **authoring, testing, building, and deploying** HHC HMI applications across all supported targets:

1. **Native Panel Player (`hhc_ui_player`)** — local touchscreen/desktop HMI (SDL2, OpenGL ES, or Linux `/dev/fb0` + evdev).
2. **Single-Binary Edge Web HMI (`hhc_ui_player --web-root`)** — built-in LAN HTTP + WebSocket server hosting the WebAssembly browser client alongside optional local display.
3. **Production Decoupled Web HMI (`hhc_backend` + Caddy/nginx)** — pure headless SCADA/tag daemon (~10 MB RSS, zero graphics/JS dependencies) behind a standard HTTPS/WSS reverse proxy.

> For a concise syntax cheat-sheet of `.hmi` elements, CSS properties, actions, and JS globals, see [AUTHORING.md](AUTHORING.md).

---

## 1. Architecture Overview

Every HHC HMI project is authored once using declarative XML markup (`.hmi`), Flexbox CSS (`.css`), SVG symbols (`.svg`), and sandboxed JavaScript (`.js`). The exact same UI engine (Skia 146 + Flexbox layout + SVG symbol engine + QuickJS-ng) runs natively in `hhc_ui_player` and inside any modern browser via WebAssembly (`hhc_web.wasm`).

```mermaid
flowchart LR
    subgraph Plant["Plant / Field Layer"]
        PLC1["Modbus TCP PLC(s)\n(e.g. 127.0.0.1:5020)"]
    end

    subgraph Backend["HHC Backend (hhc_backend or hhc_ui_player)"]
        MB["Modbus TCP Poller"]
        TE["TagEngine + LMDB Cache"]
        WS["HTTP REST + /ws/tags\n(127.0.0.1:9100)"]
        NB["Optional Northbound\nOPC UA / Modbus Slave / MQTT"]
        MB <--> TE
        TE <--> WS
        TE <--> NB
    end

    subgraph Proxy["Reverse Proxy (Caddy / nginx)"]
        TLS["HTTPS (TLS 1.3) + WSS\nStatic /app, /hmi, /fonts, manifest.json"]
    end

    subgraph Client["Browser Client (hhc_web.wasm)"]
        SHELL["hhc_web_shell.js\nMEMFS + WebSocket Bridge"]
        WASM["Skia 146 (WebGL2 / Canvas 2D)\n+ Layout + Widgets + QuickJS-ng"]
        SHELL <--> WASM
    end

    PLC1 <--> MB
    WS <--> TLS
    TLS <--> SHELL
```

### Runtime Binaries & Artifacts

| Artifact | Purpose | Key Dependencies |
|---|---|---|
| `hhc_ui_player` | Full native HMI player (desktop, fbdev, headless PNG, or single-binary LAN web server) | Skia 146, SDL2, FreeType, QuickJS-ng, TagEngine, LMDB |
| `hhc_backend` | Pure headless SCADA backend daemon for decoupled production deployments | TagEngine, Modbus/HTTP/WS/MQTT/Modbus-Slave, LMDB (**zero** Skia/SDL/GL/FreeType/QuickJS) |
| `dist/web/` (`hhc_web.wasm` + `hhc_web.js` + `hhc_web_shell.js` + `index.html`) | Browser WebAssembly HMI runtime (WebGL2 Ganesh with automatic Canvas 2D fallback) | Static files served by nginx, Caddy, or `hhc_ui_player --web-root` |

---

## 2. Prerequisites & Building from Source

### 2.1 Native Build (`hhc_ui_player` & `hhc_backend`)

Prerequisites on Linux (Ubuntu/Debian):
- CMake ≥ 3.20, Ninja (or Make), C11/C++17 compiler (GCC/Clang)
- SDL2, FreeType, Fontconfig, libpng, zlib, libjpeg-dev (optional for JPEG image tests), OpenGL ES/EGL (optional for `--gpu`)
- Prebuilt Skia 146 under `third_party/skia-146/`

```bash
# Configure and build native binaries + tests
cmake -S . -B build-native -G Ninja -DCMAKE_BUILD_TYPE=Debug
cmake --build build-native --target hhc_ui_player hhc_backend -j"$(nproc)"

# Run core verification tests
ctest --test-dir build-native --output-on-failure \
  -R "test_(http_ws|backend_catalog|markup_runtime|markup_layout|script_js|data_port|te_adapter|connectors)"
```

> **Note on Release builds:** For production binaries without tests, build with `-DCMAKE_BUILD_TYPE=Release -DHHC_BUILD_TESTS=OFF` (or build only the `hhc_ui_player` and `hhc_backend` targets). A few legacy unit tests rely on `assert()` side effects under Debug builds.

### 2.2 Browser WebAssembly Build (`hhc_web.wasm`)

Building the browser runtime requires **Emscripten SDK 4.0.7** (one-time setup):

```bash
# One-time Emscripten SDK install (cached in gitignored .cache/emsdk)
git clone https://github.com/emscripten-core/emsdk.git .cache/emsdk
.cache/emsdk/emsdk install 4.0.7
.cache/emsdk/emsdk activate 4.0.7

# Prebuild Emscripten system ports required by Skia
export PATH="$PWD/.cache/emsdk:$PWD/.cache/emsdk/upstream/emscripten:$PATH"
embuilder build freetype libpng zlib libjpeg
```

Once `emsdk` is installed, build the staged browser bundle into `dist/web/`:

```bash
# Default: WebGL2 Ganesh + automatic Canvas 2D fallback (recommended)
bash scripts/build_web.sh webgl

# Optional: smaller CPU-only Canvas 2D bundle (no WebGL2 Ganesh)
bash scripts/build_web.sh cpu
```

`scripts/build_web.sh` automatically invokes `scripts/build_skia_wasm.sh` on the first build to compile `third_party/skia-146/debbuild/wasm-<mode>/libskia.a`, builds `hhc_web_player` with `emcmake cmake`, copies the shell files into `dist/web/`, and generates a pre-compressed `hhc_web.wasm.gz`:

```text
dist/web/
├── index.html          # Viewport shell, HUD bar, loading progress bar
├── hhc_web_shell.js    # Parallel MEMFS loader, WebSocket bridge, resize/visibility hooks
├── hhc_web.js          # Emscripten ES module glue (~143 KB)
├── hhc_web.wasm        # Raw WASM binary (~5.2 MB WebGL2+CPU)
└── hhc_web.wasm.gz     # Pre-compressed gzip (~2.0 MB over the wire)
```

---

## 3. Creating an HMI Application (Step-by-Step)

Use `examples/cdu_hmi/` as a reference project. A clean HMI project directory looks like:

```text
my_hmi/
├── tags.hmi            # Single source of truth for PLCs & tag definitions
├── theme.css           # Shared palette (dark/light custom properties) & layout classes
├── header.hmi          # Reusable navigation/status bar (<fragment>)
├── overview.hmi        # Default entry screen
├── detail.hmi          # Secondary screens (navigated via nav:detail.hmi)
├── logic.js            # Sandboxed client-side JS (computed views, UI state, dialogs)
└── symbols/            # Custom SVG equipment symbols (<equip src="symbols/pump.svg">)
    └── pump.svg
```

### Step 1: Define PLC Links and the Tag Catalog (`tags.hmi`)

Every screen references a shared tag catalog via `<tags src="tags.hmi" />`. Tags can bind to the default `--modbus` CLI link or to named `<plc>` endpoints:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<tags>
  <!-- Optional named PLC links (omitting plc="" uses --modbus CLI default) -->
  <plc name="main_plc" host="192.168.10.20" port="502" unit-id="1" poll-ms="100" />

  <!-- Analog telemetry with scaling, engineering limits, and alarm thresholds -->
  <tag name="Plant/Flow_LPM"   plc="main_plc" addr="HR:0"    type="i16"  scale="0.1"  offset="0"
       unit="L/min" min="0" max="400" warn-lo="100" alarm-lo="50" default="280" desc="Coolant flow" />
  <tag name="Plant/Temp_C"     plc="main_plc" addr="HR:1"    type="i16"  scale="0.1"  offset="0"
       unit="C"     min="0" max="80"  warn-hi="35"  alarm-hi="42" default="30.0" desc="Supply temp" />

  <!-- Bit-addressed booleans inside a holding register -->
  <tag name="Plant/P01/Run"    plc="main_plc" addr="HR:70.8" type="bool" default="1" />
  <tag name="Plant/Alarm/Leak" plc="main_plc" addr="HR:73.7" type="bool" default="0" />

  <!-- Writable setpoints & commands -->
  <tag name="Plant/SP/Temp_C"  plc="main_plc" addr="HR:89"   type="i16"  scale="0.1"
       unit="C"     min="20" max="45" default="28.0" desc="Temp setpoint" />
  <tag name="Plant/Cmd/Start"  plc="main_plc" addr="HR:85.8" type="bool" default="0" />
</tags>
```

**Tag Catalog Rules:**
- **Modbus address prefixes:** `HR` / `4X` (Holding Register), `IR` / `3X` (Input Register), `DI` / `1X` (Discrete Input), `C` / `0X` (Coil). Append `.bit` (e.g., `HR:70.8`) for single-bit booleans.
- **Data types:** `bool`, `u16`, `i16`, `u32`, `i32`, `f32` (plus optional `swap="word"` / `swap="byte"` for 32-bit registers).
- **Engineering values:** `eu = raw * scale + offset`. Always specify `default` in engineering units so `--offline` testing works out of the box.
- **Safety:** `min`/`max` clamp numeric `<entry>` inputs and enforce write limits inside TagEngine.

### Step 2: Author Reusable Fragments & Screens

Create a reusable header fragment (`header.hmi`) with `{placeholder}` substitution:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<fragment>
  <view class="topbar">
    <text class="title">{title}</text>
    <view class="nav-group">
      <button class="nav-btn {overview-cls}" on-click="nav:overview.hmi">Overview</button>
      <button class="nav-btn {detail-cls}"   on-click="nav:detail.hmi">Detail</button>
      <button class="nav-btn"                on-click="theme:toggle">Theme</button>
    </view>
  </view>
</fragment>
```

Create the entry screen (`overview.hmi`):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<screen title="Plant Overview" width="1280" height="800" theme="dark">
  <tags src="tags.hmi" />
  <link rel="stylesheet" href="theme.css" />
  <script src="logic.js" />

  <include src="header.hmi" title="Plant Overview" overview-cls="active" detail-cls="" />

  <view class="grid">
    <view class="card">
      <text class="card-title">Supply Temperature</text>
      <gauge tag="Plant/Temp_C" min="0" max="80" unit="C" format="%.1f" />
      <text class="sub">Setpoint:</text>
      <entry tag="Plant/SP/Temp_C" min="20" max="45" step="0.5" format="%.1f" unit="C" />
    </view>

    <view class="card">
      <text class="card-title">Coolant Flow</text>
      <trend tag="Plant/Flow_LPM" min="0" max="400" />
      <view class="row">
        <led tag="Plant/P01/Run" />
        <text>Pump 01: {Plant/Flow_LPM} L/min</text>
      </view>
      <button on-click="toggle:Plant/Cmd/Start">Start / Stop</button>
    </view>
  </view>

  <alarms />
</screen>
```

**Supported Elements & Layout Tips:**
- **Widgets:** `view`, `text`, `value`, `button`, `toggle`, `bar`, `tank`, `thermo`, `segments`, `gauge`, `led`, `trend`, `image`, `slide`, `select`/`option`, `radio`, `entry`, `alarms`, `equip`.
- **Templating:** Use `<include src="..." />` (max depth 8) for headers/cards and `<repeat>` with `<row>` + `<template>` for repeated rows (e.g. pump banks or sensor tables).
- **CSS:** Flexbox-only subset (`display: flex|none`, `position: relative|absolute`, CSS custom properties `--*`, `gap`, `border-radius`, `box-shadow`). Unknown CSS properties or `@`-rules are flagged by `--check`.

### Step 3: Add Client-Side JavaScript (`logic.js`)

Scripts execute in a sandboxed QuickJS-ng VM (no filesystem or direct network access) identically on native players and in browsers:

```javascript
// React to tag updates without polling
tags.on("Plant/Temp_C", function (val, quality) {
  var badge = ui.byId("temp-status");
  if (!badge) return;
  if (quality !== 1) {
    badge.setText("COMM LOST");
  } else {
    badge.setText(val > 35 ? "HIGH" : "NORMAL");
  }
});

// Triggered via on-click="js:confirmStart()"
function confirmStart() {
  ui.confirm("Start Pump 01?", function (ok) {
    if (ok) {
      tags.set("Plant/Cmd/Start", true);
    }
  });
}
```

> **Best Practice — Live vs. Offline Scripts:** Avoid writing back to **read-only PLC sensor registers** from `setInterval` simulation loops in production scripts. If you want an offline demo simulator inside `logic.js`, guard it behind an explicit UI toggle or check whether live PLC data is changing; writing to a read-only Modbus register causes a PLC exception.

---

## 4. Local Development, Validation & Testing

### 4.1 Static Authoring Validation (`--check`)

Run `--check` after every edit (and in CI) to catch broken tag names, unknown `<plc>` references, invalid CSS properties, missing `<include>` files, and JS syntax/runtime errors without opening a window:

```bash
./build-native/hhc_ui_player --offline --check my_hmi/overview.hmi
```

Exit code is `0` when error-free and `1` on any error. Diagnostics print as:
`hhc_ui_player: severity: path:line:col: message`

### 4.2 Offline Desktop Preview & Visual Regression Snapshots

Preview locally using tag `default` values and `--set` overrides:

```bash
# Interactive desktop window (SDL2)
./build-native/hhc_ui_player --offline \
  --set Plant/Temp_C=37.5 \
  --set Plant/Alarm/Leak=1 \
  my_hmi/overview.hmi

# Deterministic headless PNG screenshot (great for CI diffs)
./build-native/hhc_ui_player --offline --headless \
  --width 1280 --height 800 \
  --theme dark \
  --set Plant/Temp_C=37.5 \
  --png out/overview_dark.png \
  my_hmi/overview.hmi
```

**Interactive Keyboard & Mouse Shortcuts (Native & Browser):**
- `Ctrl + Wheel` or `Ctrl + '+'` / `Ctrl + '-'`: Vector zoom
- `Shift + Drag` (native) / 2-finger pinch & drag (touch browser): Pan & zoom
- `Ctrl + 0`: Reset view
- `T`: Toggle dark/light theme
- `Esc`: Close keypad/dialog (or quit native player)

### 4.3 Live Testing Against a Modbus TCP PLC or Simulator

Omit `--offline` and point `--modbus` at your PLC or simulator:

```bash
./build-native/hhc_ui_player \
  --modbus 127.0.0.1:5020 \
  --unit-id 1 \
  --poll-ms 100 \
  my_hmi/overview.hmi
```

### 4.4 Browser Testing

**A. Offline browser preview (no C++ backend needed):**
```bash
python3 scripts/serve_web_demo.py \
  --web-dir dist/web \
  --hmi-dir examples/cdu_hmi \
  --font-dir fonts \
  --entry overview.hmi \
  --port 8080
# Open http://localhost:8080/
```

**B. Live browser preview via `hhc_ui_player`:**
```bash
./build-native/hhc_ui_player --headless \
  --modbus 127.0.0.1:5020 \
  --http-port 8081 \
  --web-root dist/web \
  examples/cdu_hmi/overview.hmi
# Open http://localhost:8081/
```

### 4.5 Browser URL Query Parameters & Routing

The browser shell (`web/hhc_web_shell.js`) supports runtime overrides via query string and hash:

| Parameter | Default | Description |
|---|---|---|
| `#<screen.hmi>` | Manifest `entry` | Load a specific screen directly (e.g. `/#pumps.hmi`); updates automatically on `nav:` |
| `?kiosk=1` | `0` | Hide the top HUD bar for fullscreen wallboards / embedded kiosks |
| `?renderer=webgl\|cpu` | `webgl` | Force WebGL2 GPU renderer or Canvas 2D CPU fallback |
| `?offline=1` | `0` | Force offline mode even if the manifest provides a `wsUrl` |
| `?token=<secret>` | *(empty)* | Pass authentication token to `/api/v1/hmi/manifest` and `/ws/tags` |
| `?ws=<url>` | Manifest `wsUrl` | Override the WebSocket tag endpoint (relative `/ws/tags` or full `wss://...`) |
| `?manifest=<url>` | `/api/v1/hmi/manifest` | Override the static/dynamic manifest URL |
| `?dpr=<float>` | `1.5` | Cap device pixel ratio (e.g. `?dpr=1` for low-power devices / 4K monitors) |
| `?fps=<int>` | `30` | Cap animation render rate (input events still paint immediately) |

---

## 5. Deployment Topologies

Choose the topology that matches your hardware and security requirements.

### Topology A — Dedicated Local Panel (Touchscreen / Embedded Linux)

Runs directly on the panel hardware with no browser overhead:

```bash
# Framebuffer touchscreen (no X11/Wayland)
./hhc_ui_player --fbdev --modbus 192.168.10.20:502 /opt/hmi/overview.hmi

# Desktop / Wayland / X11 with GPU acceleration
./hhc_ui_player --gpu --modbus 192.168.10.20:502 /opt/hmi/overview.hmi
```

### Topology B — Single-Binary Edge Device (Trusted LAN)

Serves both local/headless PLC polling and browser clients from one binary over HTTP + `ws://`:

```bash
./hhc_ui_player --headless \
  --modbus 192.168.10.20:502 \
  --http-port 8080 \
  --web-root /opt/hhc/dist/web \
  --web-token "replace-with-strong-secret" \
  /opt/hmi/overview.hmi
```

Add `--web-readonly` for monitor-only dashboards where browser users must not write to PLC tags.

### Topology C — Production Decoupled HTTPS/WSS (Recommended)

Separates **SCADA/PLC I/O** (`hhc_backend`) from **HTTPS/WSS termination and static file delivery** (Caddy or nginx). `hhc_backend` has **zero** GUI/Skia/QuickJS dependencies (~10 MB RSS, ~0% idle CPU) and binds exclusively to `127.0.0.1`.

#### Step 1: Stage Static Assets and Generate `manifest.json`

Deploy `dist/web/`, your HMI project directory, and `fonts/` to `/srv/hhc/`, then generate a static `manifest.json`:

```bash
python3 scripts/generate_manifest.py \
  --hmi-dir /srv/hhc/examples/cdu_hmi \
  --font-dir /srv/hhc/fonts \
  --entry overview.hmi \
  --ws-url /ws/tags \
  --out /srv/hhc/dist/web/manifest.json
```

> `generate_manifest.py` automatically scans `.hmi`/`.css`/`.js`/`.xml`/`.svg` for East-Asian UTF-8 characters (`0xE3..0xED`, `0xEF`) and only includes a CJK fallback font when needed (saving 4–9 MB on Latin/symbol HMIs). Pass `--cjk` to force-include CJK fonts.

#### Step 2: Run `hhc_backend` as a `systemd` Service

Create `/etc/systemd/system/hhc-backend.service`:

```ini
[Unit]
Description=HHC Headless HMI Backend (TagEngine + PLC Gateway)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=hhc
Group=hhc
WorkingDirectory=/srv/hhc
ExecStart=/usr/local/bin/hhc_backend \
  --bind 127.0.0.1 \
  --http-port 9100 \
  --modbus 192.168.10.20:502 \
  --poll-ms 100 \
  --cache-dir /var/lib/hhc/tags \
  --token YOUR_STRONG_SECRET \
  /srv/hhc/examples/cdu_hmi/tags.hmi
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/var/lib/hhc

[Install]
WantedBy=multi-user.target
```

Enable and verify:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hhc-backend
curl -s http://127.0.0.1:9100/healthz
# Expected: {"status":"ok","tags":24}
```

#### Step 3: Put Caddy or nginx in Front for HTTPS & WSS

Ready-to-use templates ship in `deploy/`:

- **Caddy** ([deploy/Caddyfile](../deploy/Caddyfile)) — automatic Let's Encrypt or internal CA TLS, automatic `.wasm.gz` pre-compression, automatic WebSocket upgrade:
  ```bash
  # Edit domain and /srv/hhc paths in deploy/Caddyfile, then:
  caddy run --config deploy/Caddyfile
  ```
- **nginx** ([deploy/nginx.conf](../deploy/nginx.conf)) — TLS 1.2/1.3, explicit `application/wasm` MIME type, `gzip_static on`, WebSocket `Upgrade`/`Connection` headers, 1-hour `proxy_read_timeout`, and `hhc-tags/` blocking:
  ```bash
  sudo cp deploy/nginx.conf /etc/nginx/sites-available/hhc-hmi.conf
  sudo ln -s /etc/nginx/sites-available/hhc-hmi.conf /etc/nginx/sites-enabled/
  sudo nginx -t && sudo systemctl reload nginx
  ```

Users open `https://hmi.example.com/?token=YOUR_STRONG_SECRET` (or omit `?token=` when authentication is handled by your reverse proxy / VPN). The browser shell automatically upgrades `/ws/tags` to `wss://hmi.example.com/ws/tags`.

---

## 6. CLI & Northbound API Reference

### 6.1 Key CLI Options

| Flag | `hhc_ui_player` | `hhc_backend` | Description |
|---|---|---|---|
| `--modbus <host:port>` | Yes | Yes | Default Modbus TCP PLC (default `127.0.0.1:5020`) |
| `--unit-id <N>` / `--poll-ms <ms>` | Yes | Yes | Modbus unit ID (`1`) and poll interval (`100` ms) |
| `--offline` / `--set <Tag>=<val>` | Yes | Yes | Run without PLC sockets; seed tag defaults/overrides |
| `--bind <addr>` | *(0.0.0.0)* | Yes (`127.0.0.1`) | HTTP/WS bind address |
| `--http-port <port>` | Yes (`0` off) | Yes (`9100`) | HTTP REST + `/ws/tags` + `/metrics` port |
| `--web-root <dir>` | Yes | No | Serve static `dist/web/` bundle from player |
| `--web-readonly` / `--readonly` | `--web-readonly` | `--readonly` | Reject all REST and WebSocket tag writes (`403` / `ack.ok=false`) |
| `--web-token` / `--token <sec>` | `--web-token` | `--token` | Require `Authorization: Bearer <sec>` or `?token=<sec>` |
| `--cache-dir <dir\|none>` | *(auto)* | Yes | LMDB cache path (`none` disables on-disk persistence) |
| `--check` / `--png <file>` | Yes | No | Static validation or headless PNG snapshot |
| `--opcua-port <port>` | Yes | Yes | Optional OPC UA northbound server (`-DHHC_ENABLE_OPCUA=ON`) |
| `--modbus-slave-port <port>` | Yes | Yes | Optional Modbus TCP slave northbound server |
| `--mqtt-broker <host:port>` | Yes | Yes | Optional MQTT 3.1.1 northbound publisher/subscriber |

### 6.2 HTTP REST & Observability Endpoints

| Method & Path | Auth Required | Description |
|---|---|---|
| `GET /healthz` | No | Liveness check: `{"status":"ok","tags":N}` |
| `GET /metrics` | No | Prometheus text exposition format (`text/plain; version=0.0.4`) |
| `GET /api/v1/tags` | If `--token` set | JSON array of all registered tags with current value, quality, timestamp |
| `GET /api/v1/tags/<path>` | If `--token` set | Single tag JSON (URL-encode `/` or pass raw path, e.g. `/api/v1/tags/CDU/T_Supply`) |
| `PUT` or `POST /api/v1/tags/<path>` | If `--token` set | Write tag value (`{"v": 28.5}` or raw JSON scalar); blocked by `--readonly` |
| `GET /api/v1/hmi/manifest` | If `--token` set (dynamic) | JSON manifest (`entry`, `files`, `fonts`, `hmiBase`, `fontBase`, `wsUrl`) |

### 6.3 WebSocket Tag Protocol (`/ws/tags`)

RFC 6455 JSON text frames supporting up to 32 concurrent browser clients per backend instance:

**Client → Server:**
```json
{"op": "sub",   "tags": [{"path": "CDU/T_Supply", "ms": 100}]}
{"op": "unsub", "tags": ["CDU/T_Supply"]}
{"op": "write", "id": 1, "path": "CDU/SP/Temp_C", "type": "f64", "v": 28.5}
```

**Server → Client:**
```json
{"op": "vqt", "items": [["CDU/T_Supply", "f64", 30.1, 1, 1735250000123, 42]]}
{"op": "ack", "id": 1, "ok": true}
```

Each `vqt` item is a 6-element tuple `[path, type, value, quality, ts_ms, version]`:

| Quality Code | Constant | UI Rendering Behavior |
|---|---|---|
| `0` | `HHC_QUAL_INIT` | Initial value before first PLC poll (not marked bad) |
| `1` | `HHC_QUAL_GOOD` | Normal live value |
| `2` | `HHC_QUAL_STALE` | Marked stale on gauges/bars/trends; listed in `<alarms />` |
| `3` | `HHC_QUAL_BAD_COMM` | Communication failure (also set client-side if WebSocket disconnects) |
| `4` | `HHC_QUAL_BAD_SENSOR` | Field sensor fault |
| `5` | `HHC_QUAL_BAD_CONFIG` | Tag/address configuration error |
| `6` | `HHC_QUAL_WRITE_PENDING` | Write queued to PLC awaiting confirmation |

---

## 7. Performance & Production Security Checklist

### Performance Best Practices
- **Serve pre-compressed WASM:** Keep `hhc_web.wasm.gz` next to `hhc_web.wasm` and enable `gzip_static on` (nginx) or `precompressed gzip` (Caddy). Cuts download from ~5.2 MB to **~2.0 MB**.
- **Cache fonts immutably:** Serve `/fonts/` with `Cache-Control: public, max-age=31536000, immutable`.
- **Avoid unnecessary CJK fonts:** `generate_manifest.py` and `http_server.cpp` automatically skip the 4–9 MB CJK fonts when `.hmi`/`.css`/`.js` files contain only Latin/punctuation/symbols (`°C`, `ΔT`, etc.).
- **Browser CPU budget:** The WASM runtime automatically:
  - Uses **WebGL2 Ganesh** with disjoint multi-rect partial repaints (falls back seamlessly to dirty-row Canvas 2D when WebGL2 is unavailable).
  - Caps animations at **30 FPS** (configurable via `?fps=`) while painting user clicks/drags immediately.
  - Pauses rendering when a browser tab is hidden (`visibilitychange`).
  - Caps DPR at **1.5** (override with `?dpr=1` on low-power ARM tablets or 4K TVs).

### Security Hardening Checklist
- [ ] **Never expose `hhc_backend` directly to the internet.** Keep `--bind 127.0.0.1` and terminate TLS 1.2/1.3 in Caddy or nginx.
- [ ] **Enable write protection or authentication.** Use `--readonly` for display-only dashboards and `--token` (plus reverse-proxy OIDC/SSO or VPN) for operator stations.
- [ ] **Block LMDB cache files.** Never expose `hhc-tags/` under `/hmi/`. Prefer `--cache-dir /var/lib/hhc/tags` outside the HMI directory, and keep the `/hmi/hhc-tags*` 404 rule in Caddy/nginx.
- [ ] **Protect internal PLC IPs (optional).** Because browser WASM loads `tags.hmi` to know tag metadata (`min`, `max`, `unit`, `alarm-*`), any `<plc host="...">` entries inside `tags.hmi` are visible to authenticated browser clients. For strict network-topology hiding, keep `<plc>` links in a backend-only `tags_plc.hmi` or rely on `--modbus` CLI flags while serving a UI-only `tags.hmi` (same `<tag>` names/limits, without internal PLC IPs).

---

## 8. Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Browser loads but values never update from PLC | Started `hhc_ui_player` or `hhc_backend` with `--offline`, or browser opened with `?offline=1` | Remove `--offline` / `?offline=1`; verify `--modbus <host:port>` matches your PLC/simulator |
| Single tag shows `BAD` (`bad_comm`) after a UI button click | A script or widget attempted to write to a read-only PLC register | Remove writes to read-only sensor registers; current `data_modbus.cpp` auto-recovers quality on the next poll cycle |
| `failed to start HTTP/WebSocket server on port 8080` | Another service is already bound to port 8080 | Choose another port (e.g. `--http-port 8081` or `9100`) and check with `ss -tlnp` |
| Browser console error: `Incorrect response MIME type` for `.wasm` | Web server missing `application/wasm` MIME mapping | Add `application/wasm wasm;` to nginx `types {}` (already in `deploy/nginx.conf`) |
| HUD pill shows `CPU` instead of `WebGL2` | Hardware acceleration disabled in browser, headless VM, or `?renderer=cpu` set | Expected safe fallback; enable browser WebGL2 or keep CPU mode for software-only hosts |
| Browser runs old WASM/HMI after rebuild | Aggressive browser cache | Keep `Cache-Control: no-cache` on `/app/*`, `/hmi/*`, `/`, and hard-refresh (`Ctrl+Shift+R`) |
| `hhc_backend` fails to start with LMDB permission error | Read-only HMI directory when default `<catalog-dir>/hhc-tags` is used | Pass `--cache-dir /var/lib/hhc/tags` (writable) or `--cache-dir none` |
| CMake fails finding `libjpeg` in an old `build/` folder | Stale `CMakeCache.txt` pointing at a moved local prefix | Configure a clean build directory (e.g. `cmake -S . -B build-native ...`) |
