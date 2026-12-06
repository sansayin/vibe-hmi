#!/bin/sh
# Round watch. Markup, theme, and script only.
#
#   examples/watch/run.sh           window, offline, 480x480
#   examples/watch/run.sh render    PNGs in examples/watch/out/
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
Usage: examples/watch/run.sh [render]

  (no arguments)    Open the clock face. Swipe sideways for Move, Outside, and Heart.
  render            Write clock, move, outdoors, and heart PNGs to examples/watch/out/.

The surface is 480x480. Faces are ordinary screens. watch.js only updates
the clock text, seeds the tags, and turns a sideways swipe into navigation.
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
    exec "$PLAYER" --font-dir "$FONT_DIR" --offline --width 480 --height 480 "$HERE/clock.hmi"
fi

case $1 in
    -h|--help|help)
        usage
        ;;
    render)
        need_player
        out="$HERE/out"
        mkdir -p "$out"
        for name in clock analog move outdoors heart; do
            render_one "$HERE/$name.hmi" "$out/$name.png" \
                --offline --headless --width 480 --height 480 --wait-ms 900
        done
        printf 'watch PNGs are in %s\n' "$out"
        ;;
    *)
        usage >&2
        exit 2
        ;;
esac
