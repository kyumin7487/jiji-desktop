#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
[ "$(uname -s)" = Darwin ] || { echo 'macOS에서 빌드하세요.' >&2; exit 1; }
/usr/bin/xcrun --find swiftc >/dev/null 2>&1 || { echo 'xcode-select --install 실행 후 다시 시도하세요.' >&2; exit 1; }
/usr/bin/python3 --version >/dev/null
MIN=14.0
export MACOSX_DEPLOYMENT_TARGET="$MIN"
mkdir -p dist
STAGE=$(mktemp -d "$PWD/dist/.build.XXXXXX")
trap 'rm -rf "$STAGE"' EXIT
APP="$STAGE/Jiji Desktop.app"
RES="$APP/Contents/Resources"
HELPER="$RES/Support/Jiji Calendar.app"
mkdir -p "$APP/Contents/MacOS" "$RES/Support" "$HELPER/Contents/MacOS"
cp native/Info.plist "$APP/Contents/Info.plist"
cp calendar-helper/Info.plist "$HELPER/Contents/Info.plist"
cp -R Web "$RES/Web"
cp -R Jiji.widget/lib "$RES/Support/lib"
cp native/updater.py "$RES/updater.py"
/usr/bin/plutil -lint "$APP/Contents/Info.plist" "$HELPER/Contents/Info.plist"
echo '캘린더 도우미 컴파일 중…'
/usr/bin/xcrun swiftc -swift-version 5 -O -framework AppKit -framework EventKit calendar-helper/main.swift -o "$HELPER/Contents/MacOS/JijiCalendar"
echo '독립 데스크탑 앱 컴파일 중…'
/usr/bin/xcrun swiftc -swift-version 5 -O -framework AppKit -framework WebKit -framework CoreGraphics -framework ServiceManagement -framework CryptoKit native/main.swift native/DesktopHost.swift native/Bootstrap.swift native/RuntimeGuard.swift -o "$APP/Contents/MacOS/JijiDesktop"
/usr/bin/codesign --force --sign - "$HELPER"
/usr/bin/codesign --force --sign - "$APP"
/usr/bin/codesign --verify --deep --strict "$APP"
if [ -d 'dist/Jiji Desktop.app' ]; then mv 'dist/Jiji Desktop.app' "dist/Jiji Desktop-previous-$(date +%s).app"; fi
mv "$APP" 'dist/Jiji Desktop.app'
echo '빌드 완료: dist/Jiji Desktop.app'
