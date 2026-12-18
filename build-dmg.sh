#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
bash build.sh
STAGE=$(mktemp -d)
trap 'rm -rf "$STAGE"' EXIT
/usr/bin/ditto 'dist/Jiji Desktop.app' "$STAGE/Jiji Desktop.app"
ln -s /Applications "$STAGE/Applications"
/usr/bin/hdiutil create -volname 'Jiji Desktop' -srcfolder "$STAGE" -format UDZO -ov 'dist/Jiji Desktop v1.0.1.dmg'
