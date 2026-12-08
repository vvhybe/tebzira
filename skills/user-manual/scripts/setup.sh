#!/usr/bin/env bash
# Installs what the user-manual scripts need, in one cache folder and nowhere else:
#   ~/.cache/user-manual/venv   Python: WeasyPrint (the PDF), markdown-it-py, segno (QR codes), pypdfium2, Pillow
#   ~/.cache/user-manual/node   Playwright 1.65 and its Chromium, for apps that don't ship their own
# Then reports the optional tools: ffmpeg (clips), gifski (finer GIFs), veraPDF (PDF/UA check).
# Set USER_MANUAL_CACHE to use another folder.
set -euo pipefail

cache="${USER_MANUAL_CACHE:-$HOME/.cache/user-manual}"
mkdir -p "$cache"

echo "Python packages -> $cache/venv"
if [ ! -x "$cache/venv/bin/python" ]; then
  python3 -m venv "$cache/venv"
fi
"$cache/venv/bin/python" -m pip install --quiet --upgrade pip
"$cache/venv/bin/python" -m pip install --quiet 'weasyprint>=66' markdown-it-py segno pypdfium2 pillow
"$cache/venv/bin/python" -c 'import weasyprint; print("  weasyprint", weasyprint.__version__)'

echo "Playwright -> $cache/node"
mkdir -p "$cache/node"
if [ ! -f "$cache/node/package.json" ]; then
  printf '{ "private": true }\n' > "$cache/node/package.json"
fi
npm install --prefix "$cache/node" --no-audit --no-fund --loglevel=error 'playwright@1.65'
(cd "$cache/node" && npx --no-install playwright install chromium)

echo "Optional tools"
report() {
  if command -v "$1" > /dev/null 2>&1; then
    echo "  found    $1"
  else
    echo "  missing  $1 ($2)"
  fi
}
report ffmpeg "needed for clips; without it, build with --no-clips"
report gifski "finer GIF colours; ffmpeg is used without it"
report verapdf "checks the PDF against PDF/UA; skipped without it"
