# HHC Technical Reference

## 1. Markup Elements (`.hmi`)

### Document & Structure
- `<screen id="..." width="1280" height="800" theme="dark|light">` — root screen
- `<link rel="stylesheet" href="theme.css" />` — external CSS
- `<script src="app.js" />` — external QuickJS controller
- `<include src="tags.hmi" />` — include shared tags or `<fragment>` markup
- `<fragment>...</fragment>` — root wrapper for reusable included files
- `<plc name="..." host="127.0.0.1" port="502" unit-id="1" poll-ms="100" />` — named Modbus PLC link
- `<tag name="Group/Tag" addr="HR:100" type="f32|i16|u16|i32|u32|bool|string" unit="%" min="0" max="100" warn-lo="..." warn-hi="..." alarm-lo="..." alarm-hi="..." default="..." plc="..." desc="..." />`

### Layout & Text
- `<view id="..." class="..." style="...">` — Flexbox container (`flex-direction: column` default)
- `<text id="..." class="...">Static text</text>` — text label
- `<image src="assets/logo.png" fit="contain|cover|fill" />` — PNG/JPEG image
- `<slide>` — swipeable slide container

### Interactive & Data Widgets
- `<value tag="..." format="%.1f" unit="%" bad-text="--" />` — formatted live tag readout
- `<button id="..." class="..." on-click="nav:page.hmi|js:fn()">Label</button>`
- `<toggle tag="..." />` — boolean switch
- `<select tag="..." options="0:Off,1:Auto,2:Manual" />` — dropdown selector
- `<radio tag="..." options="0:Normal,1:Eco,2:Maint" />` — radio button group
- `<entry tag="..." min="0" max="100" step="1" format="%.0f" unit="ms" />` — numeric keypad input
- `<bar tag="..." min="0" max="100" orientation="horizontal|vertical" zones="true" warn-lo="..." warn-hi="..." alarm-lo="..." alarm-hi="..." setpoint="..." ticks="true" show-value="true" drag="true" />`
- `<tank tag="..." min="0" max="100" orientation="vertical|horizontal" zones="true" alarm-lo="..." warn-lo="..." warn-hi="..." alarm-hi="..." setpoint="..." ticks="true" show-value="true" drag="true" />`
- `<thermo tag="..." min="0" max="120" orientation="vertical|horizontal" zones="true" warn-lo="..." warn-hi="..." alarm-lo="..." alarm-hi="..." setpoint="..." ticks="true" show-value="true" drag="true" />`
- `<segments tag="..." min="0" max="100" segments="10" orientation="horizontal|vertical" zones="true" warn-hi="..." alarm-hi="..." setpoint="..." drag="true" />`
- `<gauge tag="..." min="0" max="100" thickness="12" start-angle="135" sweep-angle="270" warn-hi="..." alarm-hi="..." setpoint="..." ticks="true" format="%.0f" unit="%" />`
- `<led tag="..." />` — status indicator dot
- `<trend tag="..." min="0" max="100" samples="60" setpoint="..." />` — live sparkline/area chart (set `width: 100%;` in CSS to fill flex parent)
- `<clock mode="analog|digital" show-seconds="true" show-digital="true" show-date="true" show-numerals="true" format="24h|12h" />` — real-time watch/clock
- `<alarms />` — live alarm table with tap-to-acknowledge

## 2. Modbus Address Syntax (`<tag addr="...">`)
- `C:<n>` or `0X:<n>` — Coil (bool)
- `DI:<n>` or `1X:<n>` — Discrete Input (bool)
- `IR:<n>` or `3X:<n>` — Input Register
- `HR:<n>` or `4X:<n>` — Holding Register (optional bit index: `HR:110.0`)

## 3. Curated CSS Properties & Theme Tokens
- **Layout:** `display`, `flex`, `flex-direction`, `flex-wrap`, `justify-content`, `align-items`, `align-self`, `gap`, `width`, `height`, `min-width`, `max-width`, `min-height`, `max-height`, `padding`, `margin`, `position`, `top`, `right`, `bottom`, `left`
- **Visual:** `background-color`, `color`, `border`, `border-width`, `border-color`, `border-radius`, `opacity`, `font-size`, `font-weight`, `font-family`, `text-align`
- **Pseudo-classes:** `:hover`, `:active`, `:focus`, `:disabled`, `:alarm`, `:warn`, `:bad`
- **Widget Theme Tokens (CSS custom properties):**
  - `--surface-color`, `--surface-recessed`, `--surface-border`
  - `--fill-color`, `--track-color`, `--accent-color`, `--knob-color`
  - `--warn-color`, `--alarm-color`, `--muted-color`, `--focus-color`
- **Dual Theme Selector:** `screen[theme="light"] { ... }`

## 4. Sandboxed QuickJS API (`.js`)
- `tags.get(path)` → current value (`number | boolean | string | null`)
- `tags.vqt(path)` → `{ value, quality, good, bad, stale, ts, version }`
- `tags.set(path, val)` → write tag
- `tags.toggle(path)` → invert boolean tag
- `tags.on(path, fn)` → returns watcher id; `tags.off(id)`
- `ui.byId(id)` → node handle with `.getAttr(k)`, `.setAttr(k, v)`, `.setText(s)`, `.addClass(c)`, `.removeClass(c)`, `.toggleClass(c)`
- `ui.nav(screenPath)` → navigate to another `.hmi`
- `ui.theme()` / `ui.theme("dark"|"light")` → get/set active theme
- `ui.zoom()` / `ui.zoom(factor)`, `ui.resetView()`
- `ui.alert(msg)`, `ui.confirm(msg, cb)`, `ui.dialog(title, opts)`
- `app.get(k)`, `app.set(k, v)`, `app.del(k)`, `app.clear()` — persistent cross-screen state
- `setTimeout(fn, ms)`, `setInterval(fn, ms)`, `clearTimeout(id)`, `clearInterval(id)`
- `console.log(...)`, `console.warn(...)`, `console.error(...)`

## 5. `hhc_ui_player` CLI Flags
- `--offline` — run TagEngine locally without Modbus TCP PLC
- `--check` — validate XML, CSS, tags, and JS, then exit (`0` = clean)
- `--headless --png <out.png> --wait-ms <ms>` — render to PNG and exit
- `--width <W> --height <H> --theme <dark|light> --zoom <Z> --font-dir <dir>`
- `--modbus <host:port> --unit-id <N> --poll-ms <ms>` — Modbus TCP PLC link
- `--http-port <port>` — HTTP REST (`/api/v1/tags`, `/healthz`) + Prometheus (`/metrics`)
- `--modbus-slave-port <port>` — Modbus TCP Slave server
- `--mqtt-broker <host:port>` — MQTT 3.1.1 telemetry publisher & command subscriber
- `--opcua-port <port>` — OPC UA Server (when compiled with `-DHHC_ENABLE_OPCUA=ON`)
