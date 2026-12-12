# 디자인 패턴 위치

| 패턴 | 파일 · 클래스 | 기능 | 왜 |
| --- | --- | --- | --- |
| Strategy | `src/engine/detectors/detector.ts` · `Detector`, `src/engine/detectors/lexiconDetector.ts` · `LexiconDetector`, `src/engine/detectors/patternDetector.ts` · `PatternDetector`, `src/engine/detectors/metricDetector.ts` · `MetricDetector` | 어휘·패턴·지표 탐지 | 탐지 방식이 달라도 `DetectHandler`는 `detect()`만 부른다. 탐지기를 더하거나 빼도 사슬은 그대로다. |
| Chain of Responsibility | `src/engine/pipeline.ts` · `CheckHandler`, `SanitizeHandler`, `SplitHandler`, `DetectHandler`, `QuoteExclusionHandler`, `GenreExclusionHandler`, `MergeHandler` | 위생 → 분리 → 탐지 → 제외 규칙 → 장르 제외 → 중복 병합 | 단계마다 자기 일만 하고 다음으로 넘긴다. 단계 추가·순서 변경이 `buildChain()` 한 곳에서 끝난다. |
| Composite | `src/engine/document.ts` · `AnalysisNode`, `DocumentNode`, `ParagraphNode`, `SentenceNode` | 문서·문단·문장별 건수·가중치·하위 순회 | 점수와 건수를 문장이든 문서든 같은 `count()`·`weight()`로 묻는다. |
| Abstract Factory | `src/engine/genre.ts` · `GenreKit`, `ReportKit`, `PaperKit`, `GeneralKit`, `MailKit` | 장르별 처방 선택기·제외 규칙·임계값 생성 | 한 장르의 세 부품이 서로 맞는 묶음으로만 만들어진다. 장르 추가는 키트 하나 추가다. |
| Builder | `src/prompt/promptBuilder.ts` · `PromptBuilder` | 대상·강도·장르·보존 규칙·고칠 곳·원문을 단계별로 조립 | 필수 단계가 빠지면 `build()`가 `MissingStepError`로 막는다. |
| Template Method | `src/prompt/exportTemplate.ts` · `ExportTemplate`, `PromptExport`, `MarkdownReportExport` | 머리 → 항목 → 꼬리 골격으로 프롬프트·보고서 출력 | 골격은 한 곳에 두고 대상별 머리·꼬리, 표 형식만 하위 클래스가 바꾼다. |
| Adapter | `src/engine/rules/lexiconAdapter.ts` · `LexiconRuleAdapter`, `src/engine/rules/patternAdapter.ts` · `TaxonomyRuleAdapter`, `src/engine/types.ts` · `Rule` | 원본 lexicon 항목·taxonomy 패턴을 내부 `Rule`로 변환 | 원본 데이터 형식이 바뀌거나 사용자 규칙이 더해져도 탐지기는 `Rule`만 안다. |
| Observer | `src/state/analysisStore.ts` · `AnalysisStore` | 입력·결과 변경을 형광펜·점수·프롬프트 미리보기에 알림 | 화면 부품은 구독만 한다(`useSyncExternalStore`). 상태 변경 규칙이 React 밖 한 곳에 있다. |
| Command | `src/state/commands.ts` · `Command`, `ToggleIgnoreCommand`, `CommandHistory` | 항목 무시/되살리기와 되돌리기 | 조작을 객체로 쌓아 두면 되돌리기가 `undo()` 하나로 된다. |
| Facade | `src/firebase/facade.ts` · `FirebaseFacade`, `src/auth/authStore.ts` · `AuthStore` | 가입·로그인·로그아웃·인증 상태 구독, Firestore 연결 | 화면과 상태 저장소는 Firebase SDK 대신 `FirebaseFacade`만 부른다. SDK 호출과 오류 번역이 한곳에 모인다. |
| Repository | `src/history/checkRepository.ts` · `CheckRepository`, `src/firebase/firestoreCheckRepository.ts` · `FirestoreCheckRepository` | 검사 기록 만들기·목록·읽기·수정·삭제 | 화면은 `CheckRepository`만 알고 저장 매체를 모른다. Firestore 호출과 저장 형식 변환(`src/history/checkModel.ts`)을 구현 뒤에 숨겨, 목록·상세 화면이 같은 인터페이스로 돈다. |
