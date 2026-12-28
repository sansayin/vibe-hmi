#!/usr/bin/env python3
"""Minimal local HTTP server for testing the Phase 1 offline WASM HMI bundle.

Serves:
  GET /                       -> dist/web/index.html
  GET /app/<file>             -> dist/web/<file> (with gzip support & application/wasm)
  GET /api/v1/hmi/manifest    -> JSON manifest of HMI project files + required fonts
  GET /hmi/<relpath>          -> files from --hmi-dir (skipping hhc-tags/ and out/)
  GET /fonts/<file>           -> files from --font-dir (with immutable cache header)
"""

import argparse
import http.server
import json
import mimetypes
import os
import posixpath
import socketserver
import urllib.parse

mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("application/javascript", ".js")


def scan_hmi_dir(hmi_dir: str):
    files = []
    has_non_ascii = False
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
            if (not has_non_ascii or not has_mono) and ext in text_exts:
                try:
                    with open(full, "rb") as f:
                        data = f.read(262144)
                    if not has_non_ascii and any((0xE3 <= b <= 0xED) or b == 0xEF for b in data):
                        has_non_ascii = True
                    if not has_mono:
                        lo = data.lower()
                        if b"jetbrains" in lo or b"monospace" in lo:
                            has_mono = True
                except OSError:
                    pass
    return files, has_non_ascii, has_mono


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


def safe_join(root_dir: str, rel_url: str):
    norm = posixpath.normpath("/" + urllib.parse.unquote(rel_url)).lstrip("/")
    if not norm or norm.startswith("..") or "/../" in norm:
        return None
    full = os.path.realpath(os.path.join(root_dir, norm))
    root_real = os.path.realpath(root_dir)
    if full != root_real and not full.startswith(root_real + os.sep):
        return None
    return full


def make_handler(web_root: str, hmi_dir: str, font_dir: str, entry: str, force_cjk: bool):
    class HhcWebHandler(http.server.BaseHTTPRequestHandler):
        def _send_bytes(self, code: int, ctype: str, data: bytes, extra_headers=None):
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            if extra_headers:
                for k, v in extra_headers.items():
                    self.send_header(k, v)
            self.end_headers()
            self.wfile.write(data)

        def _serve_file(self, full_path: str, cache_header: str, allow_gzip: bool = False):
            if not full_path or not os.path.isfile(full_path):
                self._send_bytes(404, "text/plain", b"Not Found")
                return
            ctype, _ = mimetypes.guess_type(full_path)
            if not ctype:
                ctype = "application/octet-stream"
            extra = {"Cache-Control": cache_header}
            accept_enc = self.headers.get("Accept-Encoding", "")
            gz_path = full_path + ".gz"
            use_path = full_path
            if allow_gzip and "gzip" in accept_enc and os.path.isfile(gz_path):
                use_path = gz_path
                extra["Content-Encoding"] = "gzip"
            with open(use_path, "rb") as f:
                data = f.read()
            self._send_bytes(200, ctype, data, extra)

        def do_GET(self):
            parsed = urllib.parse.urlsplit(self.path)
            path = parsed.path

            if path == "/" or path == "/index.html":
                self._serve_file(os.path.join(web_root, "index.html"), "no-cache")
                return

            if path == "/api/v1/hmi/manifest":
                files, has_non_ascii, has_mono = scan_hmi_dir(hmi_dir)
                fonts = select_fonts(font_dir, force_cjk or has_non_ascii, has_mono)
                chosen_entry = entry if entry in files else (
                    next((f for f in files if f.endswith(".hmi")), "")
                )
                payload = json.dumps({
                    "entry": chosen_entry,
                    "files": files,
                    "fonts": fonts,
                    "hmiBase": "/hmi",
                    "fontBase": "/fonts",
                }).encode("utf-8")
                self._send_bytes(200, "application/json", payload, {"Cache-Control": "no-cache"})
                return

            if path.startswith("/app/"):
                full = safe_join(web_root, path[5:])
                self._serve_file(full, "no-cache", allow_gzip=True)
                return

            if path.startswith("/hmi/"):
                full = safe_join(hmi_dir, path[5:])
                self._serve_file(full, "no-cache")
                return

            if path.startswith("/fonts/"):
                full = safe_join(font_dir, path[7:])
                self._serve_file(full, "public, max-age=31536000, immutable")
                return

            self._send_bytes(404, "text/plain", b"Not Found")

    return HhcWebHandler


def main():
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    ap = argparse.ArgumentParser(description="Serve HHC WebAssembly HMI demo")
    ap.add_argument("--port", type=int, default=8080)
    ap.add_argument("--bind", default="127.0.0.1")
    ap.add_argument("--web-root", default=os.path.join(root, "dist", "web"))
    ap.add_argument("--hmi-dir", default=os.path.join(root, "examples", "cdu_hmi"))
    ap.add_argument("--font-dir", default=os.path.join(root, "fonts"))
    ap.add_argument("--entry", default="overview.hmi")
    ap.add_argument("--cjk", action="store_true", help="Force-include CJK fallback font")
    args = ap.parse_args()

    handler = make_handler(args.web_root, args.hmi_dir, args.font_dir, args.entry, args.cjk)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer((args.bind, args.port), handler) as httpd:
        print(f"Serving HHC Web HMI at http://{args.bind}:{args.port}/ (HMI: {args.hmi_dir})")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
