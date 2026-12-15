# 구조

이 문서는 화면·처리 규칙·상태·데이터 접근·Firebase의 역할 분리와 주요 화면 흐름, Firestore 데이터 구조를 정리한다. 코드의 실제 import 방향과 `firestore.rules`의 접근 조건을 기준으로 적는다.

## 역할 분리

```mermaid
flowchart TB
  subgraph UI["화면 src/ui"]
    UI_APP["App · CheckPage · PromptPanel · ComparePanel · HitList · SavePanel · MePage · CheckDetailPage · ProfilePage · RulesPage"]
  end

  subgraph STATE["상태 src/state"]
    STORE["AnalysisStore · useAnalysisStore · commands · draftStorage · draftAutosave"]
  end

  subgraph RULES["처리 규칙"]
    ENGINE["src/engine\n검사 사슬 · 탐지기 · 문서 트리 · 장르 키트 · 점수"]
    PROMPT["src/prompt\n프롬프트 빌더 · 내보내기 템플릿 · 절차 설명"]
    COMPARE["src/compare\n변경률 · 의미 변경 · 남은 항목 · 문장 차이"]
  end

  subgraph DATA["데이터 접근"]
    HISTORY["src/history\n저장 인터페이스 · 기록 모델 · 회차 · 목록 규칙"]
    PROFILE["src/profile\n프로필 모델 · 저장 인터페이스 · useProfile"]
    RULESET["src/rules\n사용자 규칙 · 공유 · 규칙 저장 인터페이스"]
    AUTH["src/auth\nAuthStore · 로그인 폼 · 비밀번호 변경 · 계정 삭제"]
  end

  FIREBASE["src/firebase\nFirebaseFacade · FirebaseServices · Firestore*Repository · 오류 번역"]
  FB_AUTH["Firebase Authentication"]
  FB_STORE[("Firestore")]
  FB_RULES["firestore.rules"]

  UI_APP -->|"훅·저장소 사용"| STORE
  UI_APP -->|"우선 문장·점수·규칙 목록 등 직접 기능 호출"| ENGINE
  UI_APP -->|"프롬프트 생성·절차 목록"| PROMPT
  UI_APP -->|"전후 비교·문장 차이"| COMPARE
  UI_APP -->|"기록 계약·모델·훅"| HISTORY
  UI_APP -->|"프로필 훅"| PROFILE
  UI_APP -->|"사용자 규칙 훅"| RULESET
  UI_APP -->|"로그인·계정 상태 훅"| AUTH
  UI_APP -->|"오류 문구"| FIREBASE

  STORE -.->|"동적 import 검사 엔진"| ENGINE
  STORE -.->|"동적 import 비교 엔진"| COMPARE
  STORE -->|"대상·강도 타입과 상수"| PROMPT

  PROMPT -->|"분석 결과·규칙 그룹·스팬 키"| ENGINE
  COMPARE -->|"문서·분석 결과·점수"| ENGINE
  COMPARE -->|"스팬 키"| PROMPT

  HISTORY -->|"문서 트리·분석 결과·점수 타입"| ENGINE
  HISTORY -->|"회차 비교·문장 차이"| COMPARE
  HISTORY -->|"스팬 키"| PROMPT
  HISTORY -->|"CheckStoreError"| FIREBASE

  PROFILE -->|"장르 타입"| ENGINE
  PROFILE -->|"대상 AI 상수"| PROMPT
  PROFILE -->|"LoadState·useLoadable"| HISTORY
  PROFILE -->|"인증 상태"| AUTH

  RULESET -->|"규칙 타입·정규식 검사"| ENGINE
  RULESET -->|"이메일 정리·인증 상태"| AUTH
  RULESET -->|"LoadState·기록 요약 타입"| HISTORY

  AUTH -->|"FirebaseFacade·AuthError·비밀번호 정책"| FIREBASE

  FIREBASE -->|"기록 모델 변환·저장 인터페이스"| HISTORY
  FIREBASE -->|"프로필 모델 변환"| PROFILE
  FIREBASE -->|"규칙 모델 변환"| RULESET
  FIREBASE -->|"SDK 동적 import"| FB_AUTH
  FIREBASE -->|"SDK 동적 import"| FB_STORE
  FB_STORE -.->|"요청마다 규칙 검사"| FB_RULES
```

- **화면(`src/ui`)**: `App.tsx`가 주소별 화면을 고르고, 검사 화면은 `AnalysisStore` 상태를 훅으로 구독한다. `CheckPage`와 `CheckDetailPage`는 우선 문장 계산·재분석처럼 화면에 바로 필요한 함수를 `src/engine`에서 직접 가져오고, 문장별 처방과 프롬프트는 `src/prompt`, 전후 비교는 `src/compare`에 맡긴다. 화면은 Firestore SDK를 직접 부르지 않고 `src/history`·`src/profile`·`src/rules`의 저장소 훅과 `src/auth`의 상태 훅을 쓴다.
- **상태(`src/state`)**: `AnalysisStore`가 입력 글·장르·대상·강도·분석 결과·무시 집합·고친 글·비교 결과를 들고 구독자에게 알린다. 검사 엔진과 비교 엔진은 첫 실행 때 동적 import로 불러오고, 무시·되살리기는 `CommandHistory`에 명령으로 쌓는다. 초안은 `localStorage`에만 저장하며 서버로 보내지 않는다.
- **처리 규칙(`src/engine`, `src/prompt`, `src/compare`)**: `src/engine`은 위생 처리 → 문서 분리 → 탐지기 실행 → 제외·병합 사슬을 돌려 점수와 경고를 만든다. `src/prompt`는 분석 결과를 고쳐 쓰기 프롬프트와 Markdown 보고서로 조립한다. `src/compare`는 원문과 고친 글의 점수 변화·변경률·의미 변경 의심·남은 항목을 계산한다. 이 세 영역은 Firestore나 React 상태에 의존하지 않는다.
- **데이터 접근(`src/history`, `src/profile`, `src/rules`)**: 화면과 저장 매체 사이의 계약과 모델 변환을 둔다. `CheckRepository`·`ProfileRepository`·`RuleSetRepository` 인터페이스가 있고, Firestore 구현은 `src/firebase`에 있다. `src/auth`는 인증 상태 저장소와 로그인·비밀번호 변경·계정 삭제 절차를 맡고 `FirebaseFacade`를 부른다.
- **Firebase(`src/firebase`, Firebase Auth·Firestore·`firestore.rules`)**: `FirebaseFacade`가 Auth SDK 호출과 인증 상태 구독을 감싸고 `FirebaseServices`는 Auth SDK를 초기화한다. `FirebaseFacade.database()`가 Firestore 연결을 만들고 각 `Firestore*Repository`가 SDK를 동적 import해 문서를 읽고 쓴다. 클라이언트 요청은 `firestore.rules`가 경로·소유자·필드 값 범위로 거절하거나 허용한다.

## 주요 화면 흐름

```mermaid
flowchart LR
  A["첫 화면 검사\n/ · CheckPage"] --> B["결과\n점수·등급 · 형광펜 · 걸린 항목과 처방"]
  B --> C["프롬프트 복사\nPromptPanel · 대상 AI와 강도 선택"]
  C --> D["고친 글 비교\nComparePanel · 고친 글 입력 → 비교"]
  D --> E["로그인\n/login · LoginPage\n가입·로그인·비밀번호 재설정"]
  E --> F["저장\nSavePanel · 기록 저장\n고친 글 저장도 가능"]
  F --> G["내 기록\n/me · MePage\n목록·필터·정렬·쪽 나누기"]
  G --> H["상세·수정·보관·삭제\n/me/:id · CheckDetailPage\n제목·메모 수정 · 보관 · 복제 · 삭제 · 2차 비교 회차"]
  H --> I["설정\n/settings · ProfilePage\n프로필 기본값 · 비밀번호 변경 · 계정 삭제"]
  H -->|"사용자 메뉴"| I
```

- **첫 화면 검사(`/`)**: 로그인 없이 쓸 수 있다. 글을 붙여 넣거나 "예시 글 넣기"로 채우고 장르를 고른 뒤 "검사"를 누르면 `AnalysisStore.check()`가 `src/engine`을 동적 import해 검사한다. 검사는 브라우저에서만 돌고 입력 글을 서버로 보내지 않는다.
- **결과(형광펜·처방)**: 점수·등급 카드, `Highlighter`의 문장별 형광펜, `HitList`의 규칙별 처방, 문서 전체 경고, `ScoreExplainer`의 계산 설명과 `PriorityList`의 먼저 고칠 문장을 보여 준다. 무시한 지적은 `HitList`에서 `ToggleIgnoreCommand`로 상태에 넣고, `IgnoredHits`에서 되살릴 수 있다.
- **프롬프트 복사**: `PromptPanel`이 `rewritePrompt(state.result, ...)`로 프롬프트를 만들고 "프롬프트 복사"로 클립보드에 넣는다. 대상 AI와 강도는 상태 저장소에 남는다. `PriorityList`는 문장 하나만 담은 짧은 프롬프트도 만든다.
- **고친 글 비교**: `ComparePanel`에서 "고친 글" 입력칸에 고친 글을 넣고 "비교"를 누르면 `compare`가 점수 변화·변경률·의미 변경 의심·남은 AI 티를 보여 준다. 남은 곳이 있으면 "남은 곳 프롬프트 복사"를 쓸 수 있고, "고친 글 저장"으로 새 기록을 만들거나 "고친 글 기록에서 보기"로 상세로 갈 수 있다.
- **로그인**: "로그인하고 기록 저장" 단추가 `/login`으로 보낸다. `LoginPage`는 이메일·비밀번호 로그인과 가입, 비밀번호 재설정을 처리하고, 로그인 뒤 원래 보호 화면으로 돌아간다. `/me`, `/me/:id`, `/settings`는 `RequireAuth`가 막는다.
- **저장**: 로그인한 사용자가 `SavePanel`에서 제목·메모를 넣고 "기록 저장"을 누르면 `FirestoreCheckRepository.create`가 `users/{uid}/checks/{checkId}` 문서를 만든다. 저장 후 "내 기록에서 보기"로 상세를 열 수 있다.
- **내 기록**: `/me`의 `MePage`가 `CheckRepository.list(uid)`로 자기 기록을 읽어 장르·등급 필터, 정렬, 쪽 나누기, 평균·최저 점수와 등급 분포 요약, 목록 내려받기를 제공한다. 각 기록에서 상세로 가거나 바로 삭제할 수 있다.
- **상세·수정·보관·삭제**: `/me/:id`의 `CheckDetailPage`가 원문·상위 항목·처방·보고서·프롬프트를 보여 주고, 제목·메모를 수정하거나 기록을 보관·복제·삭제한다. 보관한 기록은 제목·메모를 수정할 수 없고 복제와 삭제만 된다. 같은 화면에서 고친 글을 `users/{uid}/checks/{checkId}/rounds/{roundId}` 회차로 저장하고 지울 수 있다.
- **설정**: `/settings`의 `ProfilePage`에서 표시 이름·기본 장르·기본 대상 AI를 `users/{uid}`에 저장하고, 현재 비밀번호를 확인한 뒤 비밀번호를 바꾸거나 기록·회차·내 규칙·프로필을 차례로 지우고 계정을 영구 삭제한다.

## Firebase 데이터 구조

```mermaid
erDiagram
  PROFILE {
    string displayName
    string defaultGenre
    string defaultTarget
    timestamp createdAt
    timestamp updatedAt
  }
  CHECK {
    string title
    string memo
    string genre
    string text
    number score
    string grade
    int hitCount
    array topHits
    bool archived
    timestamp createdAt
    timestamp updatedAt
  }
  ROUND {
    string text
    number beforeScore
    number afterScore
    number scoreDelta
    number changeRate
    bool changeRateEstimated
    string changeLevel
    bool improved
    timestamp createdAt
  }
  RULE_SET {
    string ownerId
    string name
    string pattern
    string prescription
    string genre
    string goodExample
    string badExample
    bool shared
    array memberIds
    timestamp createdAt
    timestamp updatedAt
  }
  PROFILE ||--o{ CHECK : "users/{uid}/checks/{checkId}"
  CHECK ||--o{ ROUND : "users/{uid}/checks/{checkId}/rounds/{roundId}"
  PROFILE ||--o{ RULE_SET : "ruleSets/{ruleSetId} · ownerId"
```

### 경로와 주요 필드

| 경로 | 주요 필드 | 규칙이 검사하는 내용 |
| --- | --- | --- |
| `users/{uid}` | `displayName`, `defaultGenre`, `defaultTarget`, `createdAt`, `updatedAt` | 필드 5개만 허용한다. 표시 이름은 40자 이하, 장르는 `보고서`·`논문`·`일반`·`메일`, 대상 AI는 `ChatGPT`·`Claude`·`Gemini`·`기타`다. 만든 시각과 수정 시각은 요청 시각과 같아야 한다. |
| `users/{uid}/checks/{checkId}` | `title`, `memo`, `genre`, `text`, `score`, `grade`, `hitCount`, `topHits`, `archived`, `createdAt`, `updatedAt` | 만들 때 필드 11개가 모두 있어야 한다. 제목 1~80자, 메모 0~500자, 원문 1~20,000자, 점수 0 이상, 등급 `낮음`·`보통`·`높음`, 걸린 곳 수 음이 아닌 정수, 상위 항목 10개 이하(각 항목은 `ruleId`·`label`·`sentence` 3필드), `archived`는 거짓, 시각은 요청 시각과 같아야 한다. |
| `users/{uid}/checks/{checkId}/rounds/{roundId}` | `text`, `beforeScore`, `afterScore`, `scoreDelta`, `changeRate`, `changeRateEstimated`, `changeLevel`, `improved`, `createdAt` | 만들 때 필드 9개가 모두 있어야 한다. 고친 글 1~20,000자, 이전·이후 점수 0 이상, 변경률 0~1, `changeLevel`은 `정상`·`경고`·`과윤문`, `changeRateEstimated`·`improved`는 불리언, 만든 시각은 요청 시각과 같아야 한다. |
| `ruleSets/{ruleSetId}` | `ownerId`, `name`, `pattern`, `prescription`, `genre`, `goodExample`, `badExample`, `shared`, `memberIds`, `createdAt`, `updatedAt` | 만들 때 필드 11개가 모두 있어야 한다. 이름 40자, 정규식 120자, 처방 200자, 정답·오답 예문 200자 이하, 장르는 `전체`·`보고서`·`논문`·`일반`·`메일`, `memberIds`는 10개 이하의 문자열 목록, 시각은 요청 시각과 같아야 한다. 수정 시 `ownerId`와 만든 시각은 바꿀 수 없다. |

### 경로별 접근 조건

| 경로 | 읽기 | 만들기 | 수정 | 삭제 |
| --- | --- | --- | --- | --- |
| `users/{uid}` | 로그인한 본인(`request.auth.uid == uid`)만 | 로그인한 본인만, 필드·값 검사를 통과해야 함 | 로그인한 본인만, `displayName`·`defaultGenre`·`defaultTarget`·`updatedAt`만 바꾸며 값 검사를 통과해야 함 | 로그인한 본인만 |
| `users/{uid}/checks/{checkId}` | 로그인한 본인만 | 로그인한 본인만, 필드 11개·값 범위를 통과한 새 문서만. 다른 사용자·비로그인 거절 | 로그인한 본인만, 보관되지 않은 기록에서 제목·메모·수정 시각만 바꾸거나 `archived`를 참으로 바꾸는 한 번의 수정만 허용. 점수·등급·원문·건수·상위 항목은 고정. 보관 후에는 모든 수정 거절 | 로그인한 본인만 |
| `users/{uid}/checks/{checkId}/rounds/{roundId}` | 로그인한 본인만 | 로그인한 본인만, 필드 9개·값 범위를 통과한 새 회차만 | 수정 규칙이 없어 본인도 거절 | 로그인한 본인만 |
| `ruleSets/{ruleSetId}` | 로그인한 소유자, 또는 `shared == true`이고 이메일 인증을 마친 `memberIds`에 이메일이 든 구성원만. 비로그인·비구성원·인증 전 구성원 거절 | 로그인한 사용자만, `ownerId`가 자기 uid이고 `shared == false`, `memberIds`가 빈 목록이며 필드·값 검사를 통과해야 함 | 로그인한 소유자만, `name`·`pattern`·`prescription`·`genre`·`goodExample`·`badExample`·`shared`·`memberIds`·`updatedAt`만 바꿀 수 있음. 공유받은 구성원과 비로그인은 거절 | 로그인한 소유자만 |
