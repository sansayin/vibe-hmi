#!/bin/sh
# Real 12.3" EV Digital Instrument Cluster (1280x480, TagEngine-driven).
#
#   examples/ev_dash/run.sh             open instrument cluster (CPU)
#   examples/ev_dash/run.sh gpu         open instrument cluster with Skia OpenGL ES + animations
#   examples/ev_dash/run.sh render      render cluster.png to examples/ev_dash/out/
#   examples/ev_dash/run.sh render gpu  render PNG using EGL headless OpenGL ES (--gpu)
#
# Driver keyboard simulation:
#   Hold [S] Accelerate | Hold [B] Brake/Regen | [1/2/3] Mode | [A/D] Turn | [L] Beam | [T] Theme | [Esc] Exit
set -eu

HERE=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$HERE/../.." && pwd)
PLAYER=${HHC_UI_PLAYER:-"$ROOT/bin/hhc_ui_player"}
FONT_DIR="$ROOT/fonts"

usage() {
    cat <<EOF
Usage: examples/ev_dash/run.sh [gpu|--gpu] [render] [extra player flags...]

  (no arguments)    Open the 1280x480 EV Instrument Cluster (offline TagEngine).
  gpu, --gpu        Enable Skia Ganesh OpenGL ES backend & 60fps animations.
  render            Write cluster.png to examples/ev_dash/out/.
EOF
}

need_player() {
    if [ ! -x "$PLAYER" ]; then
        printf 'hhc_ui player not found: %s\n' "$PLAYER" >&2
        printf 'Build it from %s, or set HHC_UI_PLAYER.\n' "$ROOT" >&2
        exit 1
    fi
}

GPU_FLAG=""
MODE="run"
EXTRA_ARGS=""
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
            EXTRA_ARGS="$EXTRA_ARGS $arg"
            ;;
    esac
done

need_player
if [ "$MODE" = "run" ]; then
    # shellcheck disable=SC2086
    exec "$PLAYER" --font-dir "$FONT_DIR" $GPU_FLAG --offline --width 1280 --height 480 $EXTRA_ARGS "$HERE/index.hmi"
fi

out="$HERE/out"
mkdir -p "$out"
printf 'render %s\n' "$out/cluster.png"
# shellcheck disable=SC2086
"$PLAYER" --font-dir "$FONT_DIR" $GPU_FLAG --offline --headless --width 1280 --height 480 --wait-ms 350 $EXTRA_ARGS --png "$out/cluster.png" "$HERE/index.hmi"
printf 'EV cluster PNG is in %s\n' "$out/cluster.png"
