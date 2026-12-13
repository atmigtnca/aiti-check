# 회차 초안과 남은 곳 목록의 깨진 값 가드

## 문제

회차 초안을 저장할 때의 정규화가 글과 판정만 보고 점수·점수 변화·변경률은 그대로 넘겼다. 계산 결과에 깨진 값이 섞이면 저장 문서에 그대로 남아, 나중에 읽을 때 0으로 다듬는 것과 어긋나는 값을 들고 다녔다. 또 회차의 남은 곳 목록 개수가 음수이면 자르기 길이가 음수가 되어 마지막 규칙을 빼고 돌려주는 엉뚱한 결과가 나왔다.

## 바꾼 것

- `src/history/rounds.ts`의 `normalizeRoundDraft`: 점수 세 값은 유한한 수로, 변경률은 0과 1 사이로, 추정·개선 표시는 참일 때만 참으로 다듬어 저장한다. 정상 값은 그대로다.
- `src/history/rounds.ts`의 `topIds`: 목록 개수를 유한하지 않으면 0개, 아니면 0 이상 정수로 다듬어 자른다.
- `test/roundDraftGuards.test.ts`: 깨진 점수 저장 차단, 변경률 범위, 음수·소수·NaN 개수 다섯 건을 고정했다.

## 확인

- 수정 전 새 시험은 점수 NaN 통과와 음수 개수에서 마지막 규칙 제외를 재현했다.
- 수정 뒤 `npx vitest run test/roundDraftGuards.test.ts test/rounds.test.ts test/roundRateGuards.test.ts` 통과, 커밋 훅의 전체 단위 시험과 `npx tsc --noEmit` 통과.
