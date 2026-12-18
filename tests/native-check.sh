#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
[ "$(uname -s)" = Darwin ] || { echo 'macOS에서 실행하세요.' >&2; exit 1; }
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
/usr/bin/xcrun swiftc native/RuntimeGuard.swift tests/runtime-guard.swift -o "$TMP/guard"
"$TMP/guard"
/usr/bin/xcrun swiftc native/Bootstrap.swift tests/migration.swift -o "$TMP/migration"
"$TMP/migration"
echo 'AppKit 및 WebKit 빌드 검사:'
bash build.sh
