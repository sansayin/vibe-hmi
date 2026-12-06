#!/bin/sh
# Simple Web Portal example built with HHC (Markup + CSS + QuickJS).
#
#   examples/portal/run.sh           open interactive portal window (1280x800, offline)
#   examples/portal/run.sh gpu       open portal window with Skia OpenGL ES (--gpu)
#   examples/portal/run.sh render    render index, devices, settings PNGs to examples/portal/out/
#   examples/portal/run.sh render gpu  render PNGs using EGL headless OpenGL ES (--gpu)
#
# HHC_UI_PLAYER overrides the binary. Default is <repo>/build/hhc_ui_player.
set -eu

HERE=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$HERE/../.." && pwd)
PLAYER=${HHC_UI_PLAYER:-"$ROOT/bin/hhc_ui_player"}
FONT_DIR="$ROOT/fonts"

usage() {
    cat <<EOF
Usage: examples/portal/run.sh [gpu|--gpu] [render]

  (no arguments)    Open the HHC Edge Portal (Dashboard, Devices, Settings).
  gpu, --gpu        Enable Skia Ganesh OpenGL ES backend (works with window or render).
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
    exec "$PLAYER" --font-dir "$FONT_DIR" $GPU_FLAG --offline --width 1280 --height 800 "$HERE/index.hmi"
fi

out="$HERE/out"
mkdir -p "$out"
for name in index devices settings; do
    render_one "$HERE/$name.hmi" "$out/$name.png" \
        $GPU_FLAG --offline --headless --width 1280 --height 800 --wait-ms 900
done
printf 'portal PNGs are in %s\n' "$out"
