# Jiji Desktop v0.2.6 — Calendar Click

v0.2.5 전용 업데이트. 달력/시계 파일만 교체합니다. EventKit 앱, 캘린더 데이터, 날씨, 할 일, 위치와 스마트 가이드는 변경하지 않습니다.

## 설치
압축 해제 후 `cd ~/Downloads/jiji-desktop-v0.2.6` 및 `bash install.sh`.

## 사용
- 월 제목: Apple Calendar 월간 보기, 오늘 날짜로 이동.
- 날짜: 해당 날짜의 일간 보기. 일정 없는 날짜도 가능.
- 배치 편집 중에는 날짜 클릭을 비활성화합니다.
- 최초 실행 시 Übersicht 등이 캘린더 앱을 제어하도록 허용하는 자동화 권한이 필요할 수 있습니다. 시스템 설정 > 개인정보 보호 및 보안 > 자동화에서 해당 앱의 Calendar 권한을 확인하세요.
- Interaction Shortcut을 설정한 경우 해당 키를 누른 채 클릭하세요.
- 날짜 이동이 실패하면 기본 Calendar 앱만 열도록 대체합니다. 자동화 권한을 확인하세요.

설치는 기존 달력 파일을 Jiji-backups에 백업합니다. EventKit 프로그램은 다시 컴파일하거나 교체하지 않습니다. Apple Calendar의 일정 수정/삭제는 하지 않습니다.

Apple 공식 Calendar Scripting Guide의 switch view / view calendar 명령 사용. 실제 macOS 권한 및 앱 실행은 별도 확인 필요.
