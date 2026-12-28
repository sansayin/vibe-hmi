<div align="center">

# ⚡ Vibe-HMI

### Vibe-code industrial HMIs, edge portals, and live telemetry dashboards in XML, CSS Flexbox, and QuickJS.

*One native Skia binary plus headless backend and WebAssembly browser runtime. Zero browser bloat. Built for humans and AI coding agents.*

<p>
  <img src="https://img.shields.io/badge/binary-native%20Linux-6366f1?style=for-the-badge" alt="Native Linux Binary" />
  <img src="https://img.shields.io/badge/renderer-Skia%20CPU%20%2B%20OpenGL%20ES-38bdf8?style=for-the-badge" alt="Skia CPU + OpenGL ES" />
  <img src="https://img.shields.io/badge/WASM-WebGL2%20%2B%20Canvas%202D%20fallback-a855f7?style=for-the-badge" alt="Browser WebAssembly WASM" />
  <img src="https://img.shields.io/badge/script-QuickJS-f59e0b?style=for-the-badge" alt="QuickJS" />
  <img src="https://img.shields.io/badge/AI%20Ready-SKILL.md%20%2B%20LLMS.txt-10b981?style=for-the-badge" alt="AI Ready" />
  <img src="https://img.shields.io/badge/platform-Linux%20x86__64-0ea5e9?style=for-the-badge" alt="Linux x86_64" />
</p>

<br />

<img src="screenshots/portal_dashboard.png" alt="Vibe-HMI Edge Portal Dashboard" width="95%" />

<p><sub><b>Edge Portal Dashboard</b> — rendered natively by <code>bin/hhc_ui_player</code> with live trend chart, KPI cards, resource meters, and alarms.</sub></p>

</div>

---

## ✨ Why Vibe-HMI?

Traditional HMI stacks force you to choose between rigid proprietary desktop tools or 200 MB+ Electron/Chromium wrappers. **Vibe-HMI** (powered by the HHC engine) packs a full vector UI runtime, QuickJS, LMDB, and an industrial tag engine into one lightweight native binary:

| | **Vibe-HMI** | Electron / Chromium HMI | Traditional SCADA Studio |
| :--- | :---: | :---: | :---: |
| **Runtime Footprint** | **~3.5 MB** native binary (UPX) | 150–300 MB | 500 MB+ |
| **Rendering Backends** | **Skia CPU + OpenGL ES 2.0/3.x (Ganesh)** | Chromium GPU | DirectX / GDI |
| **Authoring Format** | Clean **XML + CSS + JS** | HTML + bundler + node_modules | Proprietary binary blobs |
| **AI Coding Agent Loop** | Built-in `SKILL.md` + `--check` + `--png` | Requires headless Chrome | Not AI-friendly |
| **Industrial Protocols** | Modbus, OPC UA, MQTT, S7, EIP, J1939 | Needs external bridge | Licensed add-ons |
| **Startup Time** | Instant (~50 ms) | Seconds | Seconds |

---

## 📸 Live Examples & Screenshots

### 1. Dual-Dial EV Sport Instrument Cluster (`examples/ev_dash/`)
Authentic `1280×480` automotive digital cluster driven 100% by TagEngine, featuring twin `<gauge needle="true">` sport dials (0–8 ×1000 RPM with redline + 0–280 km/h), live drive modes (`ECO`/`NORMAL`/`SPORT`/`BOOST`), battery & thermal bars, turn-signal telltales, and a mini navigation panel.

<p align="center">
  <img src="screenshots/ev_cluster.png" alt="Dual-Dial EV Sport Instrument Cluster" width="95%" /><br />
  <sub><b>EV Sport Instrument Cluster</b> — rendered with OpenGL ES (<code>--gpu</code>), 60fps needle easing, Gaussian blur glow, and live keyboard driving simulation (<code>S</code> accel, <code>B</code> brake/regen).</sub>
</p>

---

### 2. Edge Portal (`examples/portal/`)
Multi-page web portal with a shared `<fragment>` navigation bar, dark/light theme switcher, live `<trend>` chart, device fleet controls, and interactive settings.

| Dashboard | Device Fleet |
| :---: | :---: |
| <img src="screenshots/portal_dashboard.png" alt="Edge Portal Dashboard" width="100%" /> | <img src="screenshots/portal_devices.png" alt="Edge Portal Devices" width="100%" /> |
| <sub>KPI cards, live throughput trend, host meters & alarms</sub> | <sub>Node health LEDs, load gauges, temp bars & restart actions</sub> |

<p align="center">
  <img src="screenshots/portal_settings.png" alt="Edge Portal Settings" width="80%" /><br />
  <sub><b>Portal Settings</b> — numeric <code>&lt;entry&gt;</code> inputs, draggable <code>&lt;bar&gt;</code> slider, <code>&lt;select&gt;</code>, <code>&lt;radio&gt;</code>, and <code>&lt;toggle&gt;</code> controls.</sub>
</p>

---

### 3. Industrial Widget Gallery (`examples/gallery/`)
Purpose-built industrial controls with native **warn & alarm zones**, setpoints, ticks, drag-to-write, and live alarm acknowledgment.

| Instruments (`<tank>` & `<thermo>` Warn/Alarm Zones) | Gauges & Arc Indicators |
| :---: | :---: |
| <img src="screenshots/gallery_instruments.png" alt="Gallery Instruments" width="100%" /> | <img src="screenshots/gallery_gauges.png" alt="Gallery Gauges" width="100%" /> |
| <sub>Vertical/horizontal tanks & thermometers with shaded warn/alarm bands</sub> | <sub>Arc gauges with glow, ticks, setpoints & dynamic threshold coloring</sub> |

---

### 4. Embedded Watch & Liquid Cooling CDU (`examples/watch/`, `examples/cdu_hmi/`)
Scales effortlessly from compact `396×484` wearable/embedded displays to `1280×800` industrial control panels.

| Analog + Digital Watch (`<clock>`) | Liquid Cooling CDU HMI |
| :---: | :---: |
| <img src="screenshots/watch_analog.png" alt="Watch Analog Face" width="230" /> | <img src="screenshots/cdu_overview.png" alt="CDU HMI Overview" width="100%" /> |
| <sub>CSS-themeable analog watch face with inset digital time</sub> | <sub>Multi-screen liquid cooling process monitor & pump controls</sub> |

---

## 🧩 Clean, AI-Readable Markup

Every screen is plain XML + CSS — trivial for both humans and LLMs to read, diff, and generate:

```xml
<!-- Analog Sport Needle Dial (60fps GPU easing + redline + glow) -->
<gauge tag="EV/MotorKrpm" min="0" max="8" major-step="1"
       start-angle="140" sweep-angle="260" warn-hi="6" alarm-hi="7"
       needle="true" unit="x1000 RPM" />

<tank tag="Demo/Level" min="0" max="100"
      zones="true" alarm-lo="10" warn-lo="25" warn-hi="80" alarm-hi="90"
      setpoint="60" ticks="true" show-value="true" drag="true" />

<thermo tag="Demo/Temp" min="0" max="100"
        zones="true" warn-hi="70" alarm-hi="85"
        setpoint="60" ticks="true" show-value="true" drag="true" />
```

---

## 🎮 OpenGL ES (GPU) Acceleration & Animation Manager

`hhc_ui_player` ships with a built-in **Skia Ganesh OpenGL ES 2.0 / 3.x** backend alongside the zero-dependency CPU rasterizer:

- **Windowed GPU (`--gpu` / `--gles`)**: Creates an SDL2 OpenGL ES 3.0/2.0 context (`SDL_GL_CONTEXT_PROFILE_ES`) and renders directly to the swapchain framebuffer with zero CPU pixel readback.
- **Headless GPU (`--gpu --headless --png`)**: Uses Mesa **EGL surfaceless** (`EGL_PLATFORM_SURFACELESS_MESA`, with automatic 1×1 pbuffer fallback) to render GPU-accelerated PNGs without X11 or Wayland.
- **Embedded GLES 2.0 Simulation on Desktop**: Force strict OpenGL ES 2.0 + software `llvmpipe` on Linux x86_64 to validate embedded ARM targets before flashing hardware:
  ```bash
  __EGL_VENDOR_LIBRARY_FILENAMES=/usr/share/glvnd/egl_vendor.d/50_mesa.json \
  LIBGL_ALWAYS_SOFTWARE=1 HHC_GLES_VERSION=2 MESA_GLES_VERSION_OVERRIDE=2.0 \
    ./bin/hhc_ui_player --font-dir ./fonts --gpu --offline --headless --wait-ms 300 \
    --png /tmp/gles2_preview.png examples/ev_dash/index.hmi
  ```
- **Controllable GPU Animation Manager (`AnimManager`)**: Automatically active in realtime GPU windows (disabled in CPU and deterministic `--png` modes):
  - Smooth 60fps easing for `<gauge>`, `<bar>`, `<tank>`, `<thermo>`, `<segments>`, and `<toggle>`
  - GPU cross-fade + slide screen transitions on `nav:*.hmi`
  - Alarm/warn breathing pulse & true Skia GPU Gaussian blur glow
  - Button press scale & dialog/keypad/select pop-in
  - Tune or disable via CLI: `--anim-speed 1.5` or `--no-anim` (and C API `hhc_ui_doc_anim_*`).

---

## 🚀 Quickstart

```bash
# Run the Dual-Dial EV Sport Cluster with OpenGL ES GPU + 60fps animations
# (Hold [S] to accelerate, [B] to brake/regen, [1-4] drive modes, [A/D] turn signals)
./examples/ev_dash/run.sh gpu

# Run the interactive Edge Portal (CPU or GPU)
./examples/portal/run.sh
./examples/portal/run.sh gpu

# Run the Widget Gallery (all widgets, warn/alarm zones, alarms)
./examples/gallery/run.sh gpu

# Run the Watch example (analog + digital clock)
./examples/watch/run.sh gpu
```

### Runtime Requirements & Setup (Linux)

The release binaries are native Linux x86_64 executables and use the standard system libraries provided by the host (they are not bundled):

- `libSDL2-2.0.so.0`, `libEGL.so.1`, `libGLESv2.so.2`
- `libfreetype.so.6`, `libfontconfig.so.1`, `libpng16.so.16`, `libz.so.1`
- Standard C/C++ runtime (`libstdc++.so.6`, `libgcc_s.so.1`, `libc.so.6`, `libm.so.6`)

On Ubuntu/Debian:

```bash
sudo apt-get install -y libsdl2-2.0-0 libegl1 libgles2 libfreetype6 \
  libfontconfig1 libpng16-16 zlib1g
```

`--gpu` / `--gles` additionally uses the host OpenGL ES / EGL driver. CPU rendering (`--headless --png`) and `hhc_backend` need only the base runtime libraries above. Fonts are bundled in `fonts/` and all examples run offline via their `run.sh` scripts (no build tools or source tree required). The browser WebAssembly demos need only a modern browser and Python 3 (`scripts/serve_web_demo.py`) — no native binaries or Linux GUI libraries are required. To combine WASM with a live tag WebSocket server, use `bin/hhc_ui_player --web-root ./dist/web` or `bin/hhc_backend` behind nginx/Caddy (see the WASM section below).

Verify the extracted package:

```bash
./bin/hhc_ui_player --font-dir ./fonts --offline --check examples/portal/index.hmi
./bin/hhc_ui_player --font-dir ./fonts --offline --headless --wait-ms 300 \
  --png /tmp/hhc_check.png examples/portal/index.hmi
```

### Browser WebAssembly (WASM) HMI

<p align="center">
  <img src="screenshots/wasm.png" alt="HHC WebAssembly Browser HMI" width="95%" /><br />
  <sub><b>Browser WebAssembly (WASM) HMI</b> — the same Skia + Flexbox + QuickJS engine running in a browser from <code>dist/web/hhc_web.wasm</code> with live WebSocket tags.</sub>
</p>

The exact same HHC UI engine (Skia 146 + Flexbox layout + SVG symbols + QuickJS-ng + TagEngine client) also runs in any modern browser from the bundled `dist/web/` WebAssembly runtime:

- `dist/web/hhc_web.wasm` (~5.2 MB) + `hhc_web.wasm.gz` (~2.0 MB pre-compressed)
- `dist/web/hhc_web.js` (Emscripten ES module glue) + `hhc_web_shell.js` (MEMFS/WebSocket bridge)
- `dist/web/index.html` (viewport shell, loading HUD, theme/zoom controls)

WASM rendering uses **WebGL2 Ganesh with automatic Canvas 2D fallback** (`?renderer=webgl|cpu`), streams live tags over `/ws/tags`, and supports touch, `#screen.hmi` routing, `?kiosk=1`, `?offline=1`, `?token=<secret>`, `?dpr=` and `?fps=`.

**A. Offline browser demo — no native binary or system libraries needed** (only Python 3 and a browser):

```bash
python3 scripts/serve_web_demo.py --port 8080 \
  --web-root ./dist/web --hmi-dir ./examples/cdu_hmi --font-dir ./fonts \
  --entry overview.hmi
# Open http://localhost:8080/
```

**B. Single-binary LAN Web HMI — `hhc_ui_player` serves both WASM and WebSocket tags:**

```bash
./bin/hhc_ui_player --font-dir ./fonts --headless --offline \
  --http-port 8080 --web-root ./dist/web \
  examples/cdu_hmi/overview.hmi
# Open http://localhost:8080/ (use --web-token SECRET to require ?token=SECRET)
```

**C. Production HTTPS/WSS — decoupled `hhc_backend` + nginx/Caddy:**

```bash
# Backend: TagEngine + PLC/HTTP/WS API on loopback (no Skia/SDL/QuickJS)
./bin/hhc_backend --bind 127.0.0.1 --http-port 9100 --offline \
  --cache-dir none examples/cdu_hmi/tags.hmi

# Static browser bundle + HMI + fonts served by deploy/nginx.conf or deploy/Caddyfile
# Generate/update the static manifest for your HMI project:
python3 scripts/generate_manifest.py --hmi-dir examples/cdu_hmi --font-dir fonts \
  --entry overview.hmi --ws-url /ws/tags --out dist/web/manifest.json
```

Use `deploy/nginx.conf` or `deploy/Caddyfile` for TLS 1.2/1.3, `application/wasm` MIME type, `.wasm.gz` pre-compression, WebSocket upgrade, and `/hmi/hhc-tags*` blocking. See `docs/DEVELOPER_MANUAL.md` for the full deployment topologies and WebSocket protocol.

### Lint & Headless PNG Rendering (CI / AI Self-Verification)

```bash
# 1. Static validation: checks XML, CSS, tags, and QuickJS (0 = zero errors)
./bin/hhc_ui_player --font-dir ./fonts --offline --check examples/portal/index.hmi

# 2. Headless render to PNG without needing X11/Wayland
./bin/hhc_ui_player --font-dir ./fonts --offline --headless --wait-ms 500 \
  --png /tmp/preview.png examples/portal/index.hmi
```

### Live Telemetry Endpoints (REST + Prometheus + Modbus Slave + MQTT)

```bash
# Start the Edge Portal with live HTTP REST/Prometheus and Modbus TCP Slave
./bin/hhc_ui_player --font-dir ./fonts --offline \
  --http-port 9100 --modbus-slave-port 5021 examples/portal/index.hmi

# Read live JSON tags or scrape Prometheus metrics
curl http://127.0.0.1:9100/api/v1/tags
curl http://127.0.0.1:9100/metrics
```

---

## 🏭 Built-In Industrial Connectivity

| Direction | Protocols | Highlights |
| :--- | :--- | :--- |
| **Northbound (SCADA / Cloud / IT)** | **OPC UA Server** (`open62541`), **HTTP REST + Prometheus**, **Modbus TCP Slave**, **MQTT 3.1.1** | Zero-copy seqlock reads, ACL & limit-checked writes, `/metrics` scraping |
| **Southbound (PLCs / Fieldbus)** | **Modbus TCP**, **Siemens S7** (ISO-on-TCP), **EtherNet/IP** (CIP Symbolic), **SocketCAN / SAE J1939** | Block coalescing, exponential backoff, PGN/SPN & DBC bitfield decoding |

---

## 🤖 Built for AI Coding Agents

Drop this repository directly into **Antigravity**, **Claude Code**, **Codex**, or **Cursor**:

1. **Auto-discovered context:** [`AGENTS.md`](AGENTS.md) and [`LLMS.txt`](LLMS.txt) sit at the root.
2. **Drop-in Agent Skill:** Copy [`skills/hhc-hmi/`](skills/hhc-hmi/) into your agent's skills folder (e.g. `~/.gemini/skills/hhc-hmi/`).
3. **Closed-loop prompting:** Ask your agent to build any HMI, lint it with `--check`, render it with `--png`, and visually inspect the screenshot:
   > *"Create a 1280×800 EV charger & battery storage HMI with a state-of-charge gauge, coolant thermometer with warn/alarm zones, and live power trend. Validate with `--check` and render a PNG to verify."*

---

## 📦 Package Layout

```text
├── bin/hhc_ui_player                  # Native Skia (CPU + OpenGL ES) + SDL2 + EGL headless runtime
├── bin/hhc_backend                    # Pure headless TagEngine + PLC/HTTP/WS backend daemon
├── dist/web/                          # Browser WebAssembly runtime (hhc_web.wasm/.js + shell + index.html)
├── deploy/                            # Production nginx.conf and Caddyfile HTTPS/WSS templates
├── fonts/                             # Bundled UI & icon fonts
├── examples/                          # 7 runnable apps (ev_dash, portal, gallery, watch, industry, cdu_hmi, frame)
├── scripts/                           # Helper scripts (manifest generator, local web demo server)
├── docs/                              # Developer manual and authoring guide
├── screenshots/                       # Rendered showcase screenshots
├── skills/hhc-hmi/SKILL.md            # Drop-in AI Agent Skill
├── skills/hhc-hmi/references/         # Authoritative widget, CSS, QuickJS & connector reference
├── LLMS.txt                           # Machine-scannable index for LLM tools
├── AGENTS.md                          # AI coding agent workflow & verification rules
└── MANIFEST.json                      # Machine-readable package manifest
```

The binaries link against standard Linux desktop libraries provided by the host (SDL2, EGL/GLES, FreeType, Fontconfig, libpng, etc.).
