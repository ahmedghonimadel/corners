#!/usr/bin/env sh
# Copies the reference site's media and fonts into web/public/cdn (git-ignored).
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${1:-$ROOT/../website}"
mkdir -p "$ROOT/web/public/cdn/shop"
cp -r "$SRC/cdn/fonts" "$ROOT/web/public/cdn/"
for d in files products collections articles; do cp -r "$SRC/cdn/shop/$d" "$ROOT/web/public/cdn/shop/"; done
echo "Assets synced from $SRC"
