# 용플래너 · Yong Planner

## 개요

- Android/iOS · 오프라인 월간 플래너
- 일정 칩 · 반복 · 시간 · 공휴일 · 알림/알람
- 여러 일정 복사·이동 · 월별 일정 텍스트 복사 · 월별 JSON 백업 및 복원
- 날짜 없는 메모 보드 · 메모 JSON 내보내기·복원 · 전체 ZIP 백업·복원
- 규칙: [UI](docs/DESIGN.md) · [3-Tier](docs/3tier-code-convention.md)

## 기술 스택

- App: RN · Expo · Expo Router · TS
- Data: SQLite · Zustand · date-fns
- Font: Pretendard 1.3.9 · SIL OFL 1.1
- Tool: Node ≥22.13.0 · Yarn 1.22.22 · ESLint · Prettier · Husky · GHA · EAS
- Holiday: [date-holidays](https://github.com/commenthol/date-holidays) · commenthol 외 · ISC / CC BY 3.0

## 명령어

```sh
yarn install                    # deps 설치
yarn expo install --check       # SDK 호환 검사
yarn expo install --fix --yarn  # SDK 호환 보정

yarn start                      # dev 서버·캐시 초기화
yarn android                    # Android 실행
yarn ios                        # iOS 실행 (macOS)
yarn rebuild                    # native 삭제·재생성

yarn apk                        # 로컬 APK (Linux/macOS)
yarn ipa                        # 로컬 IPA (macOS)
yarn submit-ipa ./app.ipa       # IPA 제출

yarn lint                       # lint 검사
yarn lint --fix                 # lint 수정
yarn format                     # fmt 적용
yarn format:check               # fmt 검사
yarn typecheck                  # TS 검사
yarn test                       # 회귀 테스트
```

### Expo SDK 의존성 점검

SDK를 업그레이드했거나 Expo Doctor에서 패키지 버전 불일치를 보고하면 다음 순서로 실행합니다.

```sh
npx expo install --fix          # 설치된 SDK에 맞게 패키지 버전 조정
npx expo-doctor                 # 의존성 호환성과 프로젝트 설정 재검사
```

첫 번째 명령은 위의 `yarn expo install --fix --yarn`과 같은 용도이므로 둘 중 하나만 실행합니다. 실행 후 `package.json`과 `yarn.lock`의 변경 사항을 확인합니다.
