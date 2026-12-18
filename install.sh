#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
bash build.sh
mkdir -p "$HOME/Applications"
APP="$HOME/Applications/Jiji Desktop.app"
STAGE=$(mktemp -d "$HOME/Applications/.jiji-native.XXXXXX")
trap 'rm -rf "$STAGE"' EXIT
/usr/bin/ditto 'dist/Jiji Desktop.app' "$STAGE/Jiji Desktop.app"
/usr/bin/codesign --verify --deep --strict "$STAGE/Jiji Desktop.app"
if [ -d "$APP" ]; then
  /usr/bin/pkill -TERM -x JijiDesktop 2>/dev/null || true
  # Wait for the existing native app to finish before replacing its executable.
  for ((i=0; i<30; i++)); do
    /usr/bin/pgrep -x JijiDesktop >/dev/null 2>&1 || break
    sleep 0.3
  done
  if /usr/bin/pgrep -x JijiDesktop >/dev/null 2>&1; then
    echo '기존 Jiji Desktop이 아직 실행 중입니다. 메뉴바에서 종료한 뒤 다시 설치하세요.' >&2
    exit 1
  fi
  mkdir -p "$HOME/Library/Application Support/Jiji Desktop/Jiji-backups"
  BACKUP="$HOME/Library/Application Support/Jiji Desktop/Jiji-backups/app-$(date +%Y%m%d-%H%M%S)-$$.app"
  mv "$APP" "$BACKUP"
fi
if ! mv "$STAGE/Jiji Desktop.app" "$APP"; then
  if [ -n "${BACKUP:-}" ]; then mv "$BACKUP" "$APP"; fi
  exit 1
fi
# The new app detects legacy apps and offers a graceful transition.
# Do not kill other Übersicht widgets or delete the user's legacy setup.
/usr/bin/open "$APP"
echo '설치 완료. 기존 Übersicht 파일과 데이터는 삭제하지 않았습니다.'
echo '중복 실행이 감지되면 새 앱의 안내에 따라 기존 앱 종료 후 전환하세요.'
