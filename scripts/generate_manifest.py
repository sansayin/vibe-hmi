#!/usr/bin/env python3
"""Generate a static manifest.json for serving an HHC Web HMI behind nginx/Caddy.

Example:
  python3 scripts/generate_manifest.py \
    --hmi-dir examples/cdu_hmi \
    --font-dir fonts \
    --entry overview.hmi \
    --ws-url /ws/tags \
    --out dist/web/manifest.json
"""

import argparse
import json
import os


def scan_hmi_dir(hmi_dir: str):
    files = []
    has_cjk = False
    has_mono = False
    skip_dirs = {"hhc-tags", "out", ".git"}
    skip_exts = {".sh", ".md", ".py", ".log", ".bak"}
    text_exts = {".hmi", ".css", ".js", ".xml", ".svg"}

    for root, dirs, filenames in os.walk(hmi_dir):
        dirs[:] = sorted(d for d in dirs if d not in skip_dirs and not d.startswith("."))
        for fname in sorted(filenames):
            if fname.startswith("."):
                continue
            ext = os.path.splitext(fname)[1].lower()
            if ext in skip_exts:
                continue
            full = os.path.join(root, fname)
            rel = os.path.relpath(full, hmi_dir).replace(os.sep, "/")
            files.append(rel)
            if (not has_cjk or not has_mono) and ext in text_exts:
                try:
                    with open(full, "rb") as f:
                        data = f.read(262144)
                    if not has_cjk and any((0xE3 <= b <= 0xED) or b == 0xEF for b in data):
                        has_cjk = True
                    if not has_mono:
                        lo = data.lower()
                        if b"jetbrains" in lo or b"monospace" in lo:
                            has_mono = True
                except OSError:
                    pass
    return files, has_cjk, has_mono


def select_fonts(font_dir: str, include_cjk: bool, include_mono: bool):
    if not os.path.isdir(font_dir):
        return []
    available = sorted(
        f for f in os.listdir(font_dir)
        if f.lower().endswith((".ttf", ".otf")) and os.path.isfile(os.path.join(font_dir, f))
    )
    preferred_core = [
        "DejaVuSans.ttf",
        "DejaVuSans-Bold.ttf",
    ]
    preferred_mono = [
        "JetBrainsMonoNerdFont-Regular.ttf",
        "JetBrainsMonoNerdFont-Bold.ttf",
    ]
    preferred_cjk = [
        "wqyMicroHeiProportional.ttf",
        "Noto Sans S Chinese.ttf",
    ]
    chosen = [f for f in preferred_core if f in available]
    if include_mono:
        chosen.extend(f for f in preferred_mono if f in available)
    if include_cjk:
        for f in preferred_cjk:
            if f in available:
                chosen.append(f)
                break
    if not chosen:
        chosen = available[:2]
    return chosen


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    ap = argparse.ArgumentParser(description="Generate static manifest.json for decoupled Web HMI hosting")
    ap.add_argument("--hmi-dir", required=True, help="HMI project directory")
    ap.add_argument("--font-dir", default=os.path.join(root, "fonts"), help="Fonts directory")
    ap.add_argument("--entry", default="", help="Default entry .hmi filename")
    ap.add_argument("--hmi-base", default="/hmi", help="Public URL prefix for HMI files")
    ap.add_argument("--font-base", default="/fonts", help="Public URL prefix for fonts")
    ap.add_argument("--ws-url", default="/ws/tags", help="WebSocket URL (relative or wss://...)")
    ap.add_argument("--cjk", action="store_true", help="Force-include CJK fallback font")
    ap.add_argument("--mono", action="store_true", help="Force-include monospace font")
    ap.add_argument("--out", required=True, help="Output manifest.json path")
    args = ap.parse_args()

    files, has_cjk, has_mono = scan_hmi_dir(args.hmi_dir)
    fonts = select_fonts(args.font_dir, args.cjk or has_cjk, args.mono or has_mono)
    entry = args.entry if args.entry in files else next((f for f in files if f.endswith(".hmi")), "")

    manifest = {
        "entry": entry,
        "files": files,
        "fonts": fonts,
        "hmiBase": args.hmi_base.rstrip("/"),
        "fontBase": args.font_base.rstrip("/"),
        "wsUrl": args.ws_url,
    }

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(f"Wrote {args.out}: entry={entry}, files={len(files)}, fonts={len(fonts)}, wsUrl={args.ws_url}")


if __name__ == "__main__":
    main()
