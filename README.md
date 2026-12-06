<div align="center">

# ⚡ Vibe-HMI

### Vibe-code industrial HMIs, edge portals, and live telemetry dashboards in XML, CSS Flexbox, and QuickJS.

*One **2.1 MB** native Skia binary. Zero browser bloat. Built for humans and AI coding agents.*

<p>
  <img src="https://img.shields.io/badge/binary-2.1%20MB%20(UPX)-6366f1?style=for-the-badge" alt="2.1 MB Binary" />
  <img src="https://img.shields.io/badge/renderer-Skia%20Vector-38bdf8?style=for-the-badge" alt="Skia Vector" />
  <img src="https://img.shields.io/badge/script-QuickJS-f59e0b?style=for-the-badge" alt="QuickJS" />
  <img src="https://img.shields.io/badge/AI%20Ready-SKILL.md%20%2B%20LLMS.txt-10b981?style=for-the-badge" alt="AI Ready" />
  <img src="https://img.shields.io/badge/platform-Linux%20x86__64-0ea5e9?style=for-the-badge" alt="Linux x86_64" />
</p>

<br />

<img src="screenshots/portal_dashboard.png" alt="Vibe-HMI Edge Portal Dashboard" width="95%" />

<p><sub><b>Edge Portal Dashboard</b> — rendered natively by <code>bin/hhc_ui_player</code> (2.1 MB) with live trend chart, KPI cards, resource meters, and alarms.</sub></p>

</div>

---

## ✨ Why Vibe-HMI?

Traditional HMI stacks force you to choose between rigid proprietary desktop tools or 200 MB+ Electron/Chromium wrappers. **Vibe-HMI** (powered by the HHC engine) packs a full vector UI runtime, QuickJS, LMDB, and an industrial tag engine into **2.1 MB**:

| | **Vibe-HMI** | Electron / Chromium HMI | Traditional SCADA Studio |
| :--- | :---: | :---: | :---: |
| **Runtime Footprint** | **2.1 MB** native binary | 150–300 MB | 500 MB+ |
| **Authoring Format** | Clean **XML + CSS + JS** | HTML + bundler + node_modules | Proprietary binary blobs |
| **AI Coding Agent Loop** | Built-in `SKILL.md` + `--check` + `--png` | Requires headless Chrome | Not AI-friendly |
| **Industrial Protocols** | Modbus, OPC UA, MQTT, S7, EIP, J1939 | Needs external bridge | Licensed add-ons |
| **Startup Time** | Instant (~50 ms) | Seconds | Seconds |

---

## 📸 Live Examples & Screenshots

### 1. Edge Portal (`examples/portal/`)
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

### 2. Industrial Widget Gallery (`examples/gallery/`)
Purpose-built industrial controls with native **warn & alarm zones**, setpoints, ticks, drag-to-write, and live alarm acknowledgment.

| Instruments (`<tank>` & `<thermo>` Warn/Alarm Zones) | Gauges & Arc Indicators |
| :---: | :---: |
| <img src="screenshots/gallery_instruments.png" alt="Gallery Instruments" width="100%" /> | <img src="screenshots/gallery_gauges.png" alt="Gallery Gauges" width="100%" /> |
| <sub>Vertical/horizontal tanks & thermometers with shaded warn/alarm bands</sub> | <sub>Arc gauges with glow, ticks, setpoints & dynamic threshold coloring</sub> |

---

### 3. Embedded Watch & Liquid Cooling CDU (`examples/watch/`, `examples/cdu_hmi/`)
Scales effortlessly from compact `396×484` wearable/embedded displays to `1280×800` industrial control panels.

| Analog + Digital Watch (`<clock>`) | Liquid Cooling CDU HMI |
| :---: | :---: |
| <img src="screenshots/watch_analog.png" alt="Watch Analog Face" width="230" /> | <img src="screenshots/cdu_overview.png" alt="CDU HMI Overview" width="100%" /> |
| <sub>CSS-themeable analog watch face with inset digital time</sub> | <sub>Multi-screen liquid cooling process monitor & pump controls</sub> |

---

## 🧩 Clean, AI-Readable Markup

Every screen is plain XML + CSS — trivial for both humans and LLMs to read, diff, and generate:

```xml
<tank tag="Demo/Level" min="0" max="100"
      zones="true" alarm-lo="10" warn-lo="25" warn-hi="80" alarm-hi="90"
      setpoint="60" ticks="true" show-value="true" drag="true" />

<thermo tag="Demo/Temp" min="0" max="100"
        zones="true" warn-hi="70" alarm-hi="85"
        setpoint="60" ticks="true" show-value="true" drag="true" />
```

---

## 🚀 Quickstart

```bash
# Run the interactive Edge Portal (offline simulated telemetry)
./examples/portal/run.sh

# Run the Widget Gallery (all widgets, warn/alarm zones, alarms)
./examples/gallery/run.sh

# Run the Watch example (analog + digital clock)
./examples/watch/run.sh
```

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
├── bin/hhc_ui_player                  # Standalone Skia + SDL2 + Headless PNG runtime (2.1 MB, UPX)
├── fonts/                             # Bundled UI & icon fonts
├── examples/                          # 6 runnable apps (portal, gallery, watch, industry, cdu_hmi, frame)
├── screenshots/                       # Rendered showcase screenshots
├── skills/hhc-hmi/SKILL.md            # Drop-in AI Agent Skill
├── skills/hhc-hmi/references/         # Authoritative widget, CSS, QuickJS & connector reference
├── LLMS.txt                           # Machine-scannable index for LLM tools
├── AGENTS.md                          # AI coding agent workflow & verification rules
└── MANIFEST.json                      # Machine-readable package manifest
```
