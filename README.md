# aiti-check
AI 티 검사기: 한국어 글의 AI 티를 찾고 고쳐 쓰기 프롬프트를 만들어 주는 웹서비스 (초급프로젝트 Term Project)

글을 붙여 넣으면 AI가 쓴 글에 흔한 표현을 규칙으로 찾아 문장별로 표시하고, 걸린 곳마다 이유와 처방을 보여 준다. 그 진단을 담은 고쳐 쓰기 프롬프트를 ChatGPT·Claude·Gemini에 붙여 넣고, 고쳐 온 글을 다시 넣으면 전후를 비교한다. 검사 결과는 점수·걸린 항목 표를 담은 마크다운 보고서로 내려받을 수 있다. 검사는 전부 브라우저에서 돈다(서버·LLM 호출 없음).

## 실행 · 빌드 · 테스트

Node 22 이상(CI는 Node 22). 에뮬레이터는 Java 21이 필요하다.

```sh
npm ci              # 의존성 설치
npm run dev         # 개발 서버 (http://localhost:5173)
npm test -- --run   # 테스트 한 번 실행 (Vitest)
npm run build       # 타입 검사 + 정적 빌드 → dist/
npm run preview     # 빌드 결과 미리 보기
npm run test:emu    # Auth·Firestore 에뮬레이터에서 인증 테스트
npm run e2e         # 에뮬레이터 + 빌드 화면으로 브라우저 시나리오
```

GitHub Actions(`.github/workflows/ci.yml`)가 push·PR마다 `npm ci`, `npm test -- --run`, `npm run build`, `npm run test:emu`, `npm run e2e`를 돈다. 에뮬레이터만 쓰므로 실제 Firebase 값은 필요 없다.

## 구조

- `src/engine`: 텍스트 위생, 문서/문단/문장 구조, 어휘·패턴·지표 탐지기, 장르 키트, 점수, 검사 사슬
- `src/prompt`: 고쳐 쓰기 프롬프트 빌더와 마크다운 보고서 내보내기 템플릿
- `src/compare`: 전후 비교(변경률, 의미 변경 의심, 새로 생긴 AI 티)
- `src/firebase`, `src/auth`: Firebase Facade와 로그인 상태 저장소
- `src/history`: 검사 기록 저장소 인터페이스, 저장 형식 ↔ 화면 모델 변환
- `src/state`, `src/ui`: 상태 저장소와 화면(검사·로그인·내 기록·기록 상세)
- `docs/patterns.md`: 디자인 패턴 위치 표

## 로그인

이메일/비밀번호 로그인은 Firebase Authentication을 쓴다. `/`(검사)는 로그인 없이 쓰고, `/me`·`/me/:id`는 로그인이 필요하다. 에뮬레이터 설정은 `firebase.json`·`.firebaserc`에 있고, 값은 `.env.local`에 둔다(키 이름은 `.env.example`). `VITE_USE_EMULATOR=1`이면 Auth(19099)·Firestore(18080) 에뮬레이터에 붙는다.

## 결과 보관과 다시 검사

검사 결과 카드의 "보고서 내려받기"는 걸린 항목 표와 문서 경고를 `ai-ti-report-YYYY-MM-DD.md` 파일로 저장한다. 파일은 브라우저 안에서 Blob으로만 만들고 서버로 보내지 않는다. 기록 상세의 "다시 검사"는 저장된 원문과 장르로 곧바로 검사해 검사 화면에 결과를 보여 준다. 걸린 항목 위에는 두 번 이상 걸린 규칙을 횟수순으로 요약해, 같은 표현이 반복된 곳을 먼저 손보게 한다.

## 검사 기록

로그인한 사용자는 검사 결과를 Firestore에 저장하고 내 기록에서 목록·상세·수정·삭제를 할 수 있다. 저장 위치는 `users/{uid}/checks/{checkId}`이고, 한 문서에는 제목(1~80자, 기본값은 원문 앞 30자), 메모(0~500자), 장르, 원문(1~20,000자), 점수, 등급, 걸린 곳 수, 걸린 항목 상위 10개, 만든·수정한 시각, 보관 여부가 들어간다. 원문이 20,000자를 넘으면 저장하지 않고 화면에 이유를 보여 준다. 화면과 상태 코드는 `src/history/checkRepository.ts`의 `CheckRepository`만 부르고, Firestore 호출은 `src/firebase/firestoreCheckRepository.ts`에 모은다. 목록 위의 "기록 찾기" 입력은 제목과 메모의 일부 글자로 기록을 걸러 내고, 맞는 기록이 없으면 빈 결과를 안내한다. 저장 카드에서 제목과 메모를 미리 적을 수 있고, 제목을 비우면 원문 앞 30자가 들어간다. 목록은 최신순·점수 높은 순·제목순으로 정렬할 수 있다.

접근은 `firestore.rules`가 정한다. `users/{uid}/checks/{checkId}`는 로그인한 사용자의 uid가 경로의 uid와 같을 때만 읽고 쓸 수 있고, 비로그인 요청은 읽기·쓰기·삭제 모두 거절한다. 문서 모양도 규칙이 검사한다. 만들 때는 필드 11개가 모두 있어야 하고 제목 1~80자, 메모 0~500자, 원문 1~20,000자, 장르·등급 열거, 점수·건수 범위, 상위 항목 10개 이하, 만든·수정 시각이 요청 시각과 같아야 한다. 수정은 제목·메모·수정 시각만 바꿀 수 있어 원문·점수·만든 시각을 덮어쓰는 요청은 거절한다. 에뮬레이터도 이 규칙으로 돌기 때문에 다른 사용자의 기록 경로나 잘못된 필드는 권한 오류가 난다.

## 성능 경계

검사는 글 전체를 197개 어휘 규칙으로 훑기 때문에, 아주 긴 반복 글에서는 정규식 역추적이 커질 수 있다. 그래서 어휘 검사는 1,024자 창과 앞뒤 320자 겹침으로 나눠 돌고, 창 경계에 걸친 매치는 넓힌 창으로 다시 확인한다. 20,000자짜리 한 글자 반복 입력도 1초 안에 끝난다.

전후 비교의 변경률은 앞뒤가 같은 구간을 빼고 글자 단위 편집 거리를 계산한다. 남은 구간이 1,600만 셀을 넘으면 글자 두 개 묶음이 얼마나 겹치는지로 선형 시간에 어림하고, 화면에 "약"을 붙여 정확한 값이 아님을 알린다. 의미 변경·새 AI 티 판정은 추정 여부와 상관없이 그대로 돈다.

## 가져온 것 / 직접 만든 것

규칙 출처: [epoko77-ai/im-not-ai](https://github.com/epoko77-ai/im-not-ai) 커밋 `06e8c3d` (MIT License, Copyright (c) 2026 epoko77-ai). 원본 LICENSE 전문은 `third_party/im-not-ai/LICENSE`에 있다.

가져온 것 (`third_party/im-not-ai/`에 원본 그대로 복사)
- `lexicon.json`: 어휘 197개(id, headword, tier, regex, regex_exclude, 장르별 change_when·keep_when·how, skip_genres, restore, 예문)
- `ai-tell-taxonomy.md`: 패턴 id·이름·심각도·처방 문구의 출처
- 원본 규약: 정당 용법 제외 창(매치 앞뒤 12자), 직접 인용 안 어휘 제외, 패턴별 횟수 조건

직접 만든 것
- 패턴 12종(A-2, A-3, A-8, A-9, A-19, C-11, D-1, D-2, D-8, H-4, I-3, J-1)의 정규식과 횟수 조건 표현(`src/engine/rules/taxonomy.ts`). 이름·심각도·처방은 원본 taxonomy에서 옮겼다.
- 지표 탐지기(쉼표 문장 비율, 연결어미 뒤 쉼표 비율, 같은 종결어미 연속, 문장 길이 균일성)와 임계값
- 장르 키트(보고서·논문·일반·메일)별 제외 규칙과 임계값, 점수 공식과 등급
- 고쳐 쓰기 프롬프트 문구, 전후 비교, 화면, 테스트 전부
