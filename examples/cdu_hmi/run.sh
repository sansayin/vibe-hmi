#!/bin/sh
# Open the CDU HMI, or render both screens to PNG.
#
#   examples/cdu_hmi/run.sh           window on Modbus 127.0.0.1:5020
#   examples/cdu_hmi/run.sh gpu       window with Skia OpenGL ES (--gpu)
#   examples/cdu_hmi/run.sh offline   window with catalog defaults, no Modbus socket
#   examples/cdu_hmi/run.sh render    PNGs in examples/cdu_hmi/out/
#   examples/cdu_hmi/run.sh render offline
#   examples/cdu_hmi/run.sh render gpu  PNGs using EGL headless OpenGL ES (--gpu)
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
Usage: examples/cdu_hmi/run.sh [gpu|--gpu] [render]

  (no arguments)    Open the CDU overview. It polls Modbus at 127.0.0.1:5020.
  gpu, --gpu        Enable Skia Ganesh OpenGL ES backend (works with window or render).
  offline           Skip Modbus and seed tags from the catalog defaults.
  render            Write overview.png and pumps.png to examples/cdu_hmi/out/.

Without offline, the window and the PNG capture poll the PLC at 127.0.0.1:5020.
The capture waits 800 ms so the first poll can land. Offline capture does not wait.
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
OFFLINE_FLAG=""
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
        offline)
            OFFLINE_FLAG="--offline"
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
    exec "$PLAYER" --font-dir "$FONT_DIR" $GPU_FLAG $OFFLINE_FLAG "$HERE/overview.hmi"
fi

out="$HERE/out"
mkdir -p "$out"
WAIT_FLAG="--wait-ms 800"
if [ -n "$OFFLINE_FLAG" ]; then
    WAIT_FLAG="--wait-ms 0"
fi
for name in overview pumps pid; do
    render_one "$HERE/$name.hmi" "$out/$name.png" \
        $GPU_FLAG $OFFLINE_FLAG --headless $WAIT_FLAG
done
printf 'CDU PNGs are in %s\n' "$out"
