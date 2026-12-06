# AGENTS.md — Working with HHC

When creating or modifying HHC screens (`.hmi`), stylesheets (`.css`), or scripts (`.js`) in this package, follow this exact workflow:

1. **Read the skill & reference first:**
   - Read `skills/hhc-hmi/SKILL.md` and `skills/hhc-hmi/references/REFERENCE.md` before writing markup or CSS so you only use supported elements, CSS properties, and JS APIs.
2. **Always run static validation (`--check`) after every edit:**
   ```bash
   ./bin/hhc_ui_player --font-dir ./fonts --offline --check <path/to/screen.hmi>
   ```
   Fix every error and warning until `--check` exits with code `0` and produces no diagnostics.
3. **Always render to PNG and visually inspect:**
   ```bash
   ./bin/hhc_ui_player --font-dir ./fonts --offline --headless --wait-ms 500 \
     --png /tmp/hhc_preview.png <path/to/screen.hmi>
   ```
   Inspect `/tmp/hhc_preview.png` to verify layout, contrast, text clipping, and widget sizing (e.g., set `width: 100%;` on `<trend>` inside flex columns).
4. **Common pitfalls to avoid:**
   - Do **not** use `border-bottom-width` / `border-top-width` — use `border` or `border-width`.
   - Do **not** use `addr="CO:0"` for Modbus coils — use `addr="C:0"` (or `0X:0`, `DI:0`, `HR:0`, `IR:0`).
   - QuickJS is sandboxed (`tags`, `ui`, `app`, `console`, `setTimeout`, `setInterval`) — there is no DOM `document` or Node `fs`.
   - For `<tank>` and `<thermo>` warn/alarm areas, always include `zones="true"` alongside `warn-lo`/`warn-hi`/`alarm-lo`/`alarm-hi`.
