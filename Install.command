#!/bin/bash
cd "$(dirname "$0")"
bash install.sh
rc=$?
printf '\n종료 코드: %s\n' "$rc"
read -r -p 'Enter를 누르면 종료합니다.' _
exit "$rc"
