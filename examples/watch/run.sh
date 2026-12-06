#!/bin/sh
# Round watch. Markup, theme, and script only.
#
#   examples/watch/run.sh           window, offline, 480x480
#   examples/watch/run.sh gpu       window with Skia OpenGL ES (--gpu)
#   examples/watch/run.sh render    PNGs in examples/watch/out/
#   examples/watch/run.sh render gpu  PNGs using EGL headless OpenGL ES (--gpu)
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
Usage: examples/watch/run.sh [gpu|--gpu] [render]

  (no arguments)    Open the clock face. Swipe sideways for Move, Outside, and Heart.
  gpu, --gpu        Enable Skia Ganesh OpenGL ES backend (works with window or render).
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

GPU_FLAG=""
MODE="run"
for arg in "$@"; do
    case $arg in
        -h|--help|help)
            usage
            exit 0
            ;;
        gpu|--gpu|--gles)
            GPU_FLAG="--gpu"
            ;;
        render)
            MODE="render"
            ;;
        *)
            usage >&2
            exit 2
            ;;
    esac
done

need_player
if [ "$MODE" = "run" ]; then
    exec "$PLAYER" --font-dir "$FONT_DIR" $GPU_FLAG --offline --width 480 --height 480 "$HERE/clock.hmi"
fi

out="$HERE/out"
mkdir -p "$out"
for name in clock analog move outdoors heart; do
    render_one "$HERE/$name.hmi" "$out/$name.png" \
        $GPU_FLAG --offline --headless --width 480 --height 480 --wait-ms 900
done
printf 'watch PNGs are in %s\n' "$out"
