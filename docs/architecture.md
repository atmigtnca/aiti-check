# 구조

이 문서는 화면·처리 규칙·상태·데이터 접근·Firebase의 역할 분리와 주요 화면 흐름, Firestore 데이터 구조를 정리한다. 코드의 실제 import 방향과 `firestore.rules`의 접근 조건을 기준으로 적는다.

## 서비스 구성

```mermaid
flowchart LR
  U["사용자 브라우저"]
  CF["Cloudflare\nDNS·프록시 · 원본 인증서"]
  VM["JCloud VM 202513715-project\nUbuntu 24.04 · nginx 1.24\n/var/www/aiti/current → releases/<태그>"]
  AUTH["Firebase Authentication"]
  DB[("Cloud Firestore\nfirestore.rules")]
  CI["GitHub Actions Release"]
  U -->|"HTTPS"| CF
  CF -->|"HTTPS"| VM
  U -->|"로그인·가입"| AUTH
  U -->|"기록 읽기·쓰기"| DB
  CI -->|"SSH"| VM
  CI -->|"서비스 계정: 규칙·인덱스 배포"| DB
```

- 정적 파일만 VM의 nginx가 서빙하고, 검사는 브라우저에서 돌며 데이터는 브라우저가 Firebase Authentication·Cloud Firestore와 직접 주고받는다.
- VM은 Ubuntu 24.04의 nginx 1.24이고 `/var/www/aiti/current`가 `/var/www/aiti/releases/<태그>`를 가리키며, Cloudflare가 DNS·프록시와 원본 인증서를 맡는다.
- Firebase는 Spark 요금제 안에서 쓰고 Cloud Functions·Storage·Hosting 같은 별도 제품은 쓰지 않는다.
- GitHub Actions Release가 테스트와 빌드 뒤 SSH로 VM에 정적 파일을 배포하고 서비스 계정으로 Firestore 규칙·인덱스를 배포한다.
- 배포 전 Auth 승인 도메인 목록에 `aiti.atmigtnca.dev`가 있는지 확인하고 없으면 기존 목록을 유지한 채 더한다.
- 공개 주소의 원본은 JCloud VM이다. 2026-12-15에 공개 주소의 `version.json`에 무작위 값을 붙여 요청하자 응답 헤더 `server`는 `cloudflare`였고, 같은 요청이 JCloud VM의 nginx 접근 로그에 남았다. VM은 2026-12-12에 만든 4 vCPU·4 GiB 인스턴스다.
- Cloudflare 터널 프로세스는 VM에서 돌지 않으며 nginx는 모든 인터페이스의 HTTP·HTTPS 요청을 직접 받는다.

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
| `users/{uid}/checks/{checkId}` | `title`, `memo`, `genre`, `text`, `score`, `grade`, `hitCount`, `topHits`, `archived`, `createdAt`, `updatedAt` | 만들 때 필드 11개가 모두 있어야 한다. 제목 1~80자, 메모 0~500자, 원문 1~20,000자, 점수 0 이상, 등급 `낮음`·`보통`·`높음`, 걸린 곳 수 음이 아닌 정수, 상위 항목 9개 이하(각 항목은 `ruleId`·`label`·`sentence` 3필드), `archived`는 거짓, 시각은 요청 시각과 같아야 한다. |
| `users/{uid}/checks/{checkId}/rounds/{roundId}` | `text`, `beforeScore`, `afterScore`, `scoreDelta`, `changeRate`, `changeRateEstimated`, `changeLevel`, `improved`, `createdAt` | 만들 때 필드 9개가 모두 있어야 한다. 고친 글 1~20,000자, 이전·이후 점수 0 이상, 변경률 0~1, `changeLevel`은 `정상`·`경고`·`과윤문`, `changeRateEstimated`·`improved`는 불리언, 만든 시각은 요청 시각과 같아야 한다. |
| `ruleSets/{ruleSetId}` | `ownerId`, `name`, `pattern`, `prescription`, `genre`, `goodExample`, `badExample`, `shared`, `memberIds`, `createdAt`, `updatedAt` | 만들 때 필드 11개가 모두 있어야 한다. 이름 40자, 정규식 120자, 처방 200자, 정답·오답 예문 200자 이하, 장르는 `전체`·`보고서`·`논문`·`일반`·`메일`, `memberIds`는 문자열 10개까지의 목록, 시각은 요청 시각과 같아야 한다. 수정 시 `ownerId`와 만든 시각은 바꿀 수 없다. |

### 경로별 접근 조건

| 경로 | 읽기 | 만들기 | 수정 | 삭제 |
| --- | --- | --- | --- | --- |
| `users/{uid}` | 로그인한 본인(`request.auth.uid == uid`)만 | 로그인한 본인만, 필드·값 검사를 통과해야 함 | 로그인한 본인만, `displayName`·`defaultGenre`·`defaultTarget`·`updatedAt`만 바꾸며 값 검사를 통과해야 함 | 로그인한 본인만 |
| `users/{uid}/checks/{checkId}` | 로그인한 본인만 | 로그인한 본인만, 필드 11개·값 범위를 통과한 새 문서만. 다른 사용자·비로그인 거절 | 로그인한 본인만, 보관되지 않은 기록에서 제목·메모·수정 시각만 바꾸거나 `archived`를 참으로 바꾸는 한 번의 수정만 허용. 점수·등급·원문·건수·상위 항목은 고정. 보관 후에는 모든 수정 거절 | 로그인한 본인만 |
| `users/{uid}/checks/{checkId}/rounds/{roundId}` | 로그인한 본인만 | 로그인한 본인만, 필드 9개·값 범위를 통과한 새 회차만 | 수정 규칙이 없어 본인도 거절 | 로그인한 본인만 |
| `ruleSets/{ruleSetId}` | 로그인한 소유자, 또는 `shared == true`이고 이메일 인증을 마친 `memberIds`에 이메일이 든 구성원만. 비로그인·비구성원·인증 전 구성원 거절 | 로그인한 사용자만, `ownerId`가 자기 uid이고 `shared == false`, `memberIds`가 빈 목록이며 필드·값 검사를 통과해야 함 | 로그인한 소유자만, `name`·`pattern`·`prescription`·`genre`·`goodExample`·`badExample`·`shared`·`memberIds`·`updatedAt`만 바꿀 수 있음. 공유받은 구성원과 비로그인은 거절 | 로그인한 소유자만 |

## Security Rules 핵심

`firestore.rules`의 소유자 확인은 모든 본인 경로의 접근이 통과해야 하는 첫 조건이다.

`firestore.rules:5-7`

```
    function isOwner(uid) {
      return request.auth != null && request.auth.uid == uid;
    }
```

검증: 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 21번

검사 기록 경로는 읽기·삭제와 만들기, 수정의 진입 조건을 모두 소유자 확인에 묶는다.

`firestore.rules:186-192`

```
    match /users/{uid}/checks/{checkId} {
      allow read, delete: if isOwner(uid);
      allow create: if isOwner(uid) && validCreate(request.resource.data);
      allow update: if isOwner(uid)
        && resource.data.archived == false
        && (validEdit(request.resource.data) || validArchive(request.resource.data));
    }
```

검증: 3, 4, 5, 6, 7, 8, 9, 10, 21번

만들 때 받는 필드와 값 범위는 `validCreate`가 정하고 `validTopHits`로 상위 항목을 검사한다.

`firestore.rules:61-75`

```
    function validCreate(d) {
      return d.keys().hasAll(['title', 'memo', 'genre', 'text', 'score', 'grade', 'hitCount', 'topHits', 'archived', 'createdAt', 'updatedAt'])
        && d.keys().size() == 11
        && validTitle(d.title)
        && validMemo(d.memo)
        && d.genre in ['보고서', '논문', '일반', '메일']
        && validText(d.text)
        && d.score is number && d.score >= 0
        && d.grade in ['낮음', '보통', '높음']
        && d.hitCount is int && d.hitCount >= 0
        && validTopHits(d.topHits)
        && d.archived == false
        && d.createdAt == request.time
        && d.updatedAt == request.time;
    }
```

검증: 12, 13, 22, 23번

`firestore.rules:30-41`

```
    function validTopHits(value) {
      return value is list && value.size() <= 9
        && (value.size() < 1 || validTopHit(value[0]))
        && (value.size() < 2 || validTopHit(value[1]))
        && (value.size() < 3 || validTopHit(value[2]))
        && (value.size() < 4 || validTopHit(value[3]))
        && (value.size() < 5 || validTopHit(value[4]))
        && (value.size() < 6 || validTopHit(value[5]))
        && (value.size() < 7 || validTopHit(value[6]))
        && (value.size() < 8 || validTopHit(value[7]))
        && (value.size() < 9 || validTopHit(value[8]));
    }
```

검증: 22, 23번

수정은 제목·메모만 바꾸는 `validEdit`와 보관 상태로 바꾸는 `validArchive` 둘 중 하나만 허용한다.

`firestore.rules:77-88`

```
    function validEdit(d) {
      return d.diff(resource.data).affectedKeys().hasOnly(['title', 'memo', 'updatedAt'])
        && validTitle(d.title)
        && validMemo(d.memo)
        && d.updatedAt == request.time;
    }

    function validArchive(d) {
      return d.diff(resource.data).affectedKeys().hasOnly(['archived', 'updatedAt'])
        && d.archived == true
        && d.updatedAt == request.time;
    }
```

검증: 8, 11, 12, 14, 15번

사용자 규칙은 소유자나 공유받은 인증 구성원만 읽고, 만들 때는 소유자·비공유·빈 멤버 목록을 요구한다.

`firestore.rules:139-153`

```
    function canReadRuleSet(d) {
      return request.auth != null
        && (d.ownerId == request.auth.uid
          || (d.shared == true && request.auth.token.email_verified == true && request.auth.token.email in d.memberIds));
    }

    match /ruleSets/{ruleSetId} {
      allow read: if canReadRuleSet(resource.data);
      allow create: if request.auth != null
        && request.resource.data.ownerId == request.auth.uid
        && request.resource.data.shared == false
        && request.resource.data.memberIds.size() == 0
        && request.resource.data.createdAt == request.time
        && request.resource.data.updatedAt == request.time
        && validRuleSet(request.resource.data);
```

검증: 18, 19, 20번
