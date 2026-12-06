#!/bin/sh
# Open the CDU HMI, or render both screens to PNG.
#
#   examples/cdu_hmi/run.sh           window on Modbus 127.0.0.1:5020
#   examples/cdu_hmi/run.sh render    PNGs in examples/cdu_hmi/out/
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
Usage: examples/cdu_hmi/run.sh [render]

  (no arguments)    Open the CDU overview. It polls Modbus at 127.0.0.1:5020.
  render            Write overview.png and pumps.png to examples/cdu_hmi/out/.

Both the window and the PNG capture poll the PLC at 127.0.0.1:5020.
The capture waits 800 ms so the first poll can land.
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
    exec "$PLAYER" --font-dir "$FONT_DIR" "$HERE/overview.hmi"
fi

case $1 in
    -h|--help|help)
        usage
        ;;
    render)
        need_player
        out="$HERE/out"
        mkdir -p "$out"
        for name in overview pumps; do
            render_one "$HERE/$name.hmi" "$out/$name.png" \
                --headless --wait-ms 800
        done
        printf 'CDU PNGs are in %s\n' "$out"
        ;;
    *)
        usage >&2
        exit 2
        ;;
esac
