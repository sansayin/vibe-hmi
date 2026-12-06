#!/bin/sh
# Open the industry panel, or render every screen to PNG.
#
#   examples/industry/run.sh           window, offline
#   examples/industry/run.sh render    PNGs in examples/industry/out/
#
# HHC_UI_PLAYER overrides the binary. Default is <repo>/build/hhc_ui_player.
# Fonts come from <repo>/fonts.
set -eu

HERE=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$HERE/../.." && pwd)
PLAYER=${HHC_UI_PLAYER:-"$ROOT/bin/hhc_ui_player"}
FONT_DIR="$ROOT/fonts"

usage() {
    cat <<EOF
Usage: examples/industry/run.sh [render]

  (no arguments)    Open the industry panel window. Tags come from gallery.js.
  render            Write one PNG per screen to examples/industry/out/.

Captures wait 900 ms so gallery.js can finish its tag story.
EOF
}

need_player() {
    if [ ! -x "$PLAYER" ]; then
        printf 'hhc_ui player not found: %s\n' "$PLAYER" >&2
        printf 'Build it from %s, or set HHC_UI_PLAYER.\n' "$ROOT" >&2
        exit 1
    fi
}

render_one() {
    screen=$1
    png=$2
    shift 2
    printf 'render %s\n' "$png"
    "$PLAYER" --font-dir "$FONT_DIR" "$@" --png "$png" "$screen"
}

if [ $# -eq 0 ]; then
    need_player
    exec "$PLAYER" --font-dir "$FONT_DIR" --offline "$HERE/index.hmi"
fi

case $1 in
    -h|--help|help)
        usage
        ;;
    render)
        need_player
        out="$HERE/out"
        mkdir -p "$out"
        for name in index images slides widgets gauges indicators trends instruments alert; do
            render_one "$HERE/$name.hmi" "$out/$name.png" \
                --offline --headless --wait-ms 900
        done
        printf 'industry PNGs are in %s\n' "$out"
        ;;
    *)
        usage >&2
        exit 2
        ;;
esac
