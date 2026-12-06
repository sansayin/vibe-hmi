#!/bin/sh
# Open the digital frame, or render the first two slides to PNG.
#
#   examples/frame/run.sh           window, offline
#   examples/frame/run.sh gpu       window with Skia OpenGL ES (--gpu)
#   examples/frame/run.sh render    PNGs in examples/frame/out/
#   examples/frame/run.sh render gpu  PNGs using EGL headless OpenGL ES (--gpu)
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
Usage: examples/frame/run.sh [gpu|--gpu] [render]

  (no arguments)    Open the frame. A new print appears every four seconds.
  gpu, --gpu        Enable Skia Ganesh OpenGL ES backend (works with window or render).
  render            Write open.png and next.png to examples/frame/out/.

open.png is the first print. next.png waits 4.5 s so the slideshow
can advance once.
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
    exec "$PLAYER" --font-dir "$FONT_DIR" $GPU_FLAG --offline "$HERE/frame.hmi"
fi

out="$HERE/out"
mkdir -p "$out"
render_one "$HERE/frame.hmi" "$out/open.png" \
    $GPU_FLAG --offline --headless --wait-ms 250
render_one "$HERE/frame.hmi" "$out/next.png" \
    $GPU_FLAG --offline --headless --wait-ms 4500
printf 'frame PNGs are in %s\n' "$out"
