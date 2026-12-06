#!/bin/sh
# Simple Web Portal example built with HHC (Markup + CSS + QuickJS).
#
#   examples/portal/run.sh           open interactive portal window (1280x800, offline)
#   examples/portal/run.sh render    render index, devices, settings PNGs to examples/portal/out/
#
# HHC_UI_PLAYER overrides the binary. Default is <repo>/build/hhc_ui_player.
set -eu

HERE=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$HERE/../.." && pwd)
PLAYER=${HHC_UI_PLAYER:-"$ROOT/bin/hhc_ui_player"}
FONT_DIR="$ROOT/fonts"

usage() {
    cat <<EOF
Usage: examples/portal/run.sh [render]

  (no arguments)    Open the HHC Edge Portal (Dashboard, Devices, Settings).
  render            Write index.png, devices.png, and settings.png to examples/portal/out/.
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
    exec "$PLAYER" --font-dir "$FONT_DIR" --offline --width 1280 --height 800 "$HERE/index.hmi"
fi

case $1 in
    -h|--help|help)
        usage
        ;;
    render)
        need_player
        out="$HERE/out"
        mkdir -p "$out"
        for name in index devices settings; do
            render_one "$HERE/$name.hmi" "$out/$name.png" \
                --offline --headless --width 1280 --height 800 --wait-ms 900
        done
        printf 'portal PNGs are in %s\n' "$out"
        ;;
    *)
        usage >&2
        exit 2
        ;;
esac
