#!/usr/bin/env bash
# Builds a whole user manual in one command: checks, pictures, clips, PDF, web edition, review sheet.
# Usage: build.sh <manual.json> [--lang xx] [--no-capture] [--no-clips] [--no-pdf]
#   --no-capture  use the pictures already in build/ (the app need not be running)
#   --no-clips    no GIF or MP4, and so no web edition; the PDF still shows each clip's frames
#   --no-pdf      skip the PDF (and its checks); the web edition is still built
# It stops at the first stage that fails and names it.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cache="${USER_MANUAL_CACHE:-$HOME/.cache/user-manual}"
py="$cache/venv/bin/python"

usage() {
  echo "usage: build.sh <manual.json> [--lang xx] [--no-capture] [--no-clips] [--no-pdf]" >&2
  exit 2
}

manual=""
lang=""
capture=1
clips=1
pdf=1
while [ $# -gt 0 ]; do
  case "$1" in
    --lang)
      [ $# -ge 2 ] || usage
      lang="$2"
      shift 2
      ;;
    --no-capture) capture=0; shift ;;
    --no-clips) clips=0; shift ;;
    --no-pdf) pdf=0; shift ;;
    -h | --help) usage ;;
    -*)
      echo "unknown option: $1" >&2
      usage
      ;;
    *)
      [ -z "$manual" ] || usage
      manual="$1"
      shift
      ;;
  esac
done
[ -n "$manual" ] || usage
[ -f "$manual" ] || { echo "no manual at $manual" >&2; exit 2; }
manual="$(cd "$(dirname "$manual")" && pwd)/$(basename "$manual")"
dir="$(dirname "$manual")"

stage=""
on_exit() {
  local status=$?
  if [ "$status" -ne 0 ] && [ -n "$stage" ]; then
    printf '\nstopped at: %s\n' "$stage" >&2
  fi
}
trap on_exit EXIT
step() {
  stage="$1"
  printf '\n== %s\n' "$1"
}

lang_args=()
if [ -n "$lang" ]; then
  lang_args=(--lang "$lang")
fi

step "1/9 setup"
if [ ! -x "$py" ] || ! command -v node > /dev/null 2>&1; then
  echo "the skill's tools are not installed: run bash $here/setup.sh" >&2
  exit 1
fi
if [ "$clips" = 1 ] && ! command -v ffmpeg > /dev/null 2>&1; then
  echo "ffmpeg is required for clips; install it or build with --no-clips" >&2
  exit 1
fi
echo "ok"

step "2/9 manifests"
node "$here/manifest.mjs" "$manual"

step "3/9 writing"
node "$here/lint.mjs" "$manual"

step "4/9 labels"
node "$here/labels.mjs" "$manual"

step "5/9 pictures"
if [ "$capture" = 1 ]; then
  node "$here/capture.mjs" "$manual" ${lang_args[@]+"${lang_args[@]}"}
else
  echo "skipped (--no-capture): using the pictures already in build/"
fi

step "6/9 clips"
if [ "$clips" = 1 ]; then
  node "$here/encode.mjs" --manual "$manual" ${lang_args[@]+"${lang_args[@]}"}
else
  echo "skipped (--no-clips): no GIF or MP4, and no web edition"
  base="$("$py" -c 'import json, sys; w = json.load(open(sys.argv[1])).get("web") or {}; print(w.get("base", "") if w.get("enabled") else "")' "$manual")"
  if [ -n "$base" ]; then
    echo "warning: the PDF's QR codes open $base; they work only once a full build's web edition is published there" >&2
  fi
fi

step "7/9 book"
build_args=(--no-clips)
if [ "$pdf" = 0 ]; then build_args+=(--no-pdf); fi
if [ "$clips" = 0 ]; then build_args+=(--no-web); fi
"$py" "$here/build.py" "$manual" ${lang_args[@]+"${lang_args[@]}"} "${build_args[@]}"

langs="$lang"
if [ -z "$langs" ]; then
  langs="$("$py" -c 'import json, sys; print(" ".join(json.load(open(sys.argv[1]))["languages"]))' "$manual")"
fi
pdfs=()
if [ "$pdf" = 1 ]; then
  for l in $langs; do
    for f in "$dir/build/$l/"*-manual-"$l".pdf; do
      [ -f "$f" ] && pdfs+=("$f")
    done
  done
fi

step "8/9 accessibility"
if [ ${#pdfs[@]} -eq 0 ]; then
  echo "no PDF to check"
elif command -v verapdf > /dev/null 2>&1; then
  for f in "${pdfs[@]}"; do
    report="$(verapdf --flavour ua1 --format text "$f" 2>&1 || true)"
    echo "$report"
    case "$report" in
      *FAIL*)
        echo "veraPDF: $f does not meet PDF/UA-1" >&2
        exit 1
        ;;
      *PASS*) ;;
      *)
        echo "veraPDF could not check $f (see its report above)" >&2
        exit 1
        ;;
    esac
  done
else
  echo "skipped: veraPDF is not installed (the PDF is tagged, but not checked against PDF/UA-1)"
fi

step "9/9 contact sheets"
for f in ${pdfs[@]+"${pdfs[@]}"}; do
  "$py" "$here/contact_sheet.py" "$f" "$(dirname "$f")/contact-sheet.png"
done

stage=""
printf '\nDone.\n'
for f in ${pdfs[@]+"${pdfs[@]}"}; do
  pages="$("$py" -c 'import sys, pypdfium2; print(len(pypdfium2.PdfDocument(sys.argv[1])))' "$f")"
  echo "  $f  ($pages pages)"
  echo "  $(dirname "$f")/contact-sheet.png  (look at every page before it leaves your hands)"
done
if [ -f "$dir/build/web/index.html" ]; then
  echo "  $dir/build/web/  (the web edition: publish this folder at web.base)"
fi
