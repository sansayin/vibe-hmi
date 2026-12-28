# Authoring card

An HMI is markup (`.hmi`), JavaScript, and tag definitions. The player is `hhc_ui_player`. Custom C or C++ widgets are an engine extension, not the authoring path. JavaScript cannot touch the filesystem or the network.

## Elements

`screen`, `view`, `text`, `value`, `button`, `toggle`, `bar`, `tank`, `thermo`, `segments`, `gauge`, `led`, `trend`, `image`, `slide`, `select`, `option`, `radio`, `entry`, `alarms`.

`bar`, `tank`, `thermo`, and `segments` share the bar widget. `tank` and `thermo` are vertical.

Metadata, not drawn: `link`, `style`, `script`, `tag`, `tags`.

## CSS

Flexbox only. Properties that apply:

`display` (`flex` or `none`), `position` (`relative` or `absolute`), `top`, `right`, `bottom`, `left`, `width`, `height`, `min-width`, `max-width`, `min-height`, `max-height`, `margin` and sides, `padding` and sides, `flex-direction`, `flex-wrap`, `justify-content`, `align-items`, `align-self`, `flex-grow`, `flex-shrink`, `flex-basis`, `flex`, `gap`, `row-gap`, `column-gap`, `background`, `background-color`, `border`, `border-width`, `border-color`, `border-radius`, `opacity`, `box-shadow`, `overflow`, `color`, `font-family`, `font-size`, `font-weight`, `font-style`, `text-align`, `line-height`.

Custom properties (`--*`) are allowed. Unknown properties, other `display` or `position` values, and `@`-rules are errors. Other bad values are ignored.

## Actions

On `on-click` or `on-change`:

- `write:Tag=value`
- `toggle:Tag`
- `nav:other.hmi` (path stays inside the screen directory)
- `theme:dark`, `theme:light`, or `theme:toggle`
- `zoom:in`, `zoom:out`, `zoom:reset`, or `zoom:1.5`
- `js:` followed by a JavaScript expression. The event is `event` (`nodeId`, `dx`, `dy`, `width`).

## JavaScript

Globals: `tags.get`, `tags.vqt`, `tags.set`, `tags.toggle`, `tags.on`, `tags.off`, `ui.byId`, `ui.nav`, `ui.theme`, `ui.zoom`, `ui.resetView`, `ui.alert`, `ui.confirm`, `ui.dialog`, `app.get`, `app.set`, `app.del`, `app.clear`, `console.log`, `console.warn`, `console.error`, `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval`.

A node from `ui.byId` has `getAttr`, `setAttr`, `setText`, `addClass`, `removeClass`, `toggleClass`.

## Tags

One catalog per project:

```xml
<tags src="tags.hmi" />
```

`tags.hmi` root is `<tags>` and contains `<plc>`, `<tag>`, and nested `<tags src>`. Screens use the tag names.

`<plc name="cdu" host="10.0.0.8" port="502" unit-id="1" poll-ms="100" />` is one Modbus TCP link. `name` and `host` are required. `port` defaults to 502, `unit-id` to 1, and `poll-ms` to 100. A duplicate name keeps the first link and reports an error.

`<tag plc="cdu" ...>` reads and writes that link. A tag with no `plc` uses the player `--modbus` link, which defaults to `127.0.0.1:5020`. An unknown `plc` name is an error.

`<tag>` fields: `name`, `plc`, `addr`, `type` (`bool`, `u16`, `i16`, `u32`, `i32`, `f32`, or empty), `scale`, `offset`, `swap`, `unit`, `desc`, `default`, `min`, `max`, `alarm-hi`, `alarm-lo`, `warn-hi`, `warn-lo`.

`default` is an engineering value. Offline mode seeds it before `--set`. A duplicate name keeps the first definition and reports an error. A tag that no widget uses is silent.

Address forms: `HR`, `IR`, `DI`, `C`, `0X`, `1X`, `3X`, `4X`, plus an optional bit (`HR:70.8`).

`tag="..."`, `{Tag}` in text, and `write:` / `toggle:` must name a defined tag.

## Include

```xml
<include src="header.hmi" title="CDU Pumps" pumps-class="primary" />
```

The included file root is `<fragment>`. Every attribute except `src` replaces `{key}` in the fragment. Keys are lowercase. Depth limit is 8. A cycle is an error. An include cannot contain `<link>`, `<style>`, or `<script>`. `<tag>` definitions inside it merge into the screen. A nested `<tags src>` loads next to the include file.

## Repeat

```xml
<repeat>
  <row label="P01" tag="CDU/P01/Run" />
  <template>
    <led id="led-{label}" tag="{tag}" />
  </template>
</repeat>
```

One `<template>` and zero or more `<row>` elements. Each row clones the template children and replaces `{ident}` from that row's attributes. Unknown keys stay as written. The template's own text is not cloned.

## Entry and alarms

`<entry tag="CDU/SP/Temp_C" min="20" max="45" step="0.1" format="%.1f" unit="C" />` opens a keypad. The first key replaces the current value. OK clamps to the entry limits, or the tag limits when the entry omits them, rounds to `step`, and writes the tag. Cancel and Escape close it.

`<alarms />` lists every tag that is in warning, alarm, or bad or stale quality. Click a row to acknowledge it until the value changes. An empty list says "No active alarms".

Bad or stale quality redraws the gauge, bar, and trend with a mark. INIT is not bad.

## Check

```sh
hhc_ui_player --offline --check examples/cdu_hmi/overview.hmi
```

Load still succeeds when diagnostics exist. `--check` prints `hhc_ui_player: severity: path:line:col: message` and exits 1 when any error is present, including a script error. It does not open a window. With both `--check` and `--png`, the check wins.
