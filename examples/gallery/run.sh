#!/bin/sh
# Open the gallery, or render every screen to PNG.
#
#   examples/gallery/run.sh           window, offline
#   examples/gallery/run.sh gpu       window with Skia OpenGL ES (--gpu)
#   examples/gallery/run.sh render    PNGs in examples/gallery/out/
#   examples/gallery/run.sh render gpu  PNGs using EGL headless OpenGL ES (--gpu)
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
Usage: examples/gallery/run.sh [gpu|--gpu] [render]

  (no arguments)    Open the gallery window. Tags come from gallery.js.
  gpu, --gpu        Enable Skia Ganesh OpenGL ES backend (works with window or render).
  render            Write one PNG per screen to examples/gallery/out/.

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
    exec "$PLAYER" --font-dir "$FONT_DIR" $GPU_FLAG --offline "$HERE/index.hmi"
fi

out="$HERE/out"
mkdir -p "$out"
for name in index images slides widgets gauges indicators trends instruments alert; do
    render_one "$HERE/$name.hmi" "$out/$name.png" \
        $GPU_FLAG --offline --headless --wait-ms 900
done
printf 'gallery PNGs are in %s\n' "$out"
