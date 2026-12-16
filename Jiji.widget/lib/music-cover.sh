#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
id=${1:-}
[[ "$id" =~ ^[A-Za-z0-9_-]{1,128}$ ]] || exit 0
work=$(/usr/bin/mktemp -d "${TMPDIR:-/tmp}/jiji-cover.XXXXXX")
trap 'rm -rf "$work"' EXIT
result=$(/usr/bin/osascript music-cover.applescript "$work/raw" "$id")
[[ "$result" == ok && -s "$work/raw" ]] || exit 0
/usr/bin/sips -s format jpeg -s formatOptions 65 -Z 180 "$work/raw" --out "$work/cover.jpg" >/dev/null 2>&1 || exit 0
[ "$(/usr/bin/stat -f %z "$work/cover.jpg")" -le 100000 ] || exit 0
/usr/bin/base64 -i "$work/cover.jpg" | /usr/bin/tr -d '\n'
