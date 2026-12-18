#!/bin/bash
# Reopen the unchanged old environment. Native-only changes are not merged back.
set -euo pipefail
/usr/bin/pkill -TERM -x JijiDesktop 2>/dev/null || true
for ((i=0; i<30; i++)); do
  /usr/bin/pgrep -x JijiDesktop >/dev/null 2>&1 || break
  sleep 0.3
done
if /usr/bin/pgrep -x JijiDesktop >/dev/null 2>&1; then
  echo 'Jiji Desktop 메뉴에서 종료한 뒤 다시 실행하세요.' >&2
  exit 1
fi
/usr/bin/open -a Übersicht
if [ -d "$HOME/Applications/Jiji Menu.app" ]; then /usr/bin/open "$HOME/Applications/Jiji Menu.app"; fi
echo '기존 앱 복구 완료. 로그인 항목에서 Jiji Desktop을 비활성화하면 새 앱의 재실행을 막을 수 있습니다.'
