---
name: hhc-hmi
description: Author, style, script, validate, and visually verify HHC (Headless HMI Creator) screens (.hmi), CSS stylesheets, QuickJS controllers, and industrial TagEngine bindings. Use when creating or editing HMI dashboards, edge portals, watch faces, or industrial control panels with hhc_ui_player.
---

# HHC HMI Authoring Skill

Build crisp, zero-error HHC applications using XML markup (`.hmi`), curated CSS Flexbox (`.css`), and sandboxed QuickJS (`.js`), verified with `hhc_ui_player`.

For the complete catalog of widgets, attributes, CSS properties, and JS APIs, read [references/REFERENCE.md](references/REFERENCE.md).

## Core Authoring Workflow (Always Follow)

1. **Pick a starting structure:**
   - Single-screen app: one `.hmi` + `theme.css` + optional `.js`.
   - Multi-page app / portal: shared `tags.hmi` (`<include src="tags.hmi" />`), shared `navbar.hmi` (`<fragment>`), `theme.css`, `app.js`, and one `.hmi` per page (see `examples/portal/`).
2. **Author with supported primitives only:**
   - Check [references/REFERENCE.md](references/REFERENCE.md) for valid tags, CSS properties, and Modbus address syntax (`C:`, `DI:`, `IR:`, `HR:`).
   - Use CSS custom properties (`--surface-color`, `--surface-recessed`, `--surface-border`, `--fill-color`, `--warn-color`, `--alarm-color`, `--track-color`, `--knob-color`, `--muted-color`, `--focus-color`) and `screen[theme="light"]` for dual dark/light themes.
3. **Validate statically (`--check`):**
   ```bash
   ./bin/hhc_ui_player --font-dir ./fonts --offline --check path/to/screen.hmi
   ```
   Exit code must be `0` with zero diagnostics.
4. **Render headlessly and inspect the PNG:**
   ```bash
   ./bin/hhc_ui_player --font-dir ./fonts --offline --headless --wait-ms 500 \
     --png /tmp/screen.png path/to/screen.hmi
   ```
   Open `/tmp/screen.png` and verify alignment, spacing, contrast, and full-width charts/bars. Iterate until visually clean.

## Key Authoring Rules & Gotchas

- **Explicit flex widths:** `<trend>` defaults to `240px` wide; set `width: 100%;` in CSS when placing it in a flex column.
- **Supported border CSS:** Use `border: 1px solid var(--surface-border);` or `border-width: 1px;`. Per-side properties like `border-bottom-width` are not supported.
- **Warn & alarm zones:** `<bar>`, `<tank>`, `<thermo>`, and `<segments>` draw shaded warn/alarm regions when `zones="true"` is set along with `warn-lo`, `warn-hi`, `alarm-lo`, `alarm-hi`, and optional `setpoint` + `ticks="true"`.
- **Modbus tag addresses:** Use `C:<n>` (or `0X:<n>`) for coils, `DI:<n>` (or `1X:<n>`) for discrete inputs, `IR:<n>` (or `3X:<n>`) for input registers, and `HR:<n>` (or `4X:<n>`) for holding registers (bit access: `HR:10.0`).
- **QuickJS sandbox:** Only `tags`, `ui`, `app`, `console`, `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval` are exposed. Use `app.get()`/`app.set()` to persist state across `ui.nav(...)` page transitions.
- **Interactive actions:** Wire buttons with `on-click="nav:other.hmi"` or `on-click="js:myFunc()"`.

## Connecting to Live Industrial Protocols

Launch `hhc_ui_player` with live northbound/southbound endpoints:
```bash
# Live Modbus TCP PLC + Prometheus/REST API + Modbus TCP Slave
./bin/hhc_ui_player --font-dir ./fonts \
  --modbus 192.168.1.10:502 --http-port 9100 --modbus-slave-port 5021 \
  app/index.hmi

# Offline portal with live HTTP REST/Prometheus + MQTT broker
./bin/hhc_ui_player --font-dir ./fonts --offline \
  --http-port 9100 --mqtt-broker 127.0.0.1:1883 \
  examples/portal/index.hmi
```
