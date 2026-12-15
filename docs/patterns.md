# 디자인 패턴

이 저장소는 GoF 패턴 10종 + Repository(GoF 아님)를 사용한다. 아래 표의 분류는 생성·구조·행위이며, 각 절은 이 서비스에서 실제로 맡은 일과 코드 위치를 적는다.

| 패턴 | 분류 | 한 줄 역할 |
| --- | --- | --- |
| Strategy | 행위 | 어휘·패턴·지표처럼 탐지 방식이 다른 탐지기를 같은 `Detector` 계약으로 교체한다. |
| Chain of Responsibility | 행위 | 위생 처리부터 탐지·제외·병합까지 검사 단계를 사슬로 잇는다. |
| Composite | 구조 | 문서·문단·문장을 같은 노드 계약으로 묶어 건수와 가중치를 합산한다. |
| Abstract Factory | 생성 | 장르마다 처방 선택기·제외 정책·임계값을 서로 맞는 한 묶음으로 만든다. |
| Builder | 생성 | 프롬프트의 필수 조각을 단계별로 모아 빠짐없이 조립한다. |
| Template Method | 행위 | 머리·항목·꼬리 골격을 한 곳에 두고 출력 종류별 부분만 하위 클래스가 바꾼다. |
| Adapter | 구조 | 원본 어휘와 패턴 정의, 사용자 규칙을 탐지기가 아는 `Rule` 계약으로 바꾼다. |
| Observer | 행위 | 분석 상태 변경을 화면과 초안 저장기가 구독해 함께 갱신한다. |
| Command | 행위 | 무시·되살리기 조작을 실행과 되돌리기가 있는 객체로 기록한다. |
| Facade | 구조 | Firebase 인증과 Firestore 연결, 오류 번역을 `FirebaseFacade` 뒤에 숨긴다. |
| Repository | 구조 | 화면이 Firestore 대신 `CheckRepository` 계약으로 기록을 다루게 한다. |

## Strategy

### 해결할 문제

검사할 규칙은 한 가지 방식으로 찾을 수 없다. 어휘는 lexicon 항목의 정규식과 제외 문맥으로 찾고, 패턴은 taxonomy 정의와 횟수·심각도 조정을 거치며, 쉼표 비율·같은 종결어미 연속 같은 지표는 문장 통계로 계산한다. 탐지 방식마다 필요한 입력과 결과 계산이 달라, 검사 사슬이 모든 탐지 방식을 직접 알면 새 탐지기를 더할 때마다 사슬 코드를 고쳐야 한다.

### 선택 이유

탐지기마다 `Detector`의 `detect(ctx)` 하나만 구현하고 `DetectHandler`는 그 계약만 부른다. `if` 분기 하나에 모든 탐지 방식을 넣으면 방식별 상태와 계산이 한 함수에 섞이고, 새 탐지기마다 분기와 반환 모양을 다시 맞춰야 한다. Strategy로 나누면 탐지기 추가는 클래스 하나와 `defaultDetectors()`의 한 줄 추가로 끝나고, 탐지기별 시험도 따로 둘 수 있다.

### 구조도

```mermaid
classDiagram
  class Detector {
    <<interface>>
    +name
    +detect(ctx) DetectorOutput
  }
  class DetectContext {
    +doc
    +genre
    +selector
    +thresholds
  }
  class DetectorOutput {
    +spans
    +warnings
  }
  class LexiconDetector {
    +name
    +detect(ctx) DetectorOutput
  }
  class PatternDetector {
    +name
    +detect(ctx) DetectorOutput
  }
  class MetricDetector {
    +name
    +detect(ctx) DetectorOutput
  }
  class DetectHandler {
    +process(ctx) CheckContext
  }
  Detector <|.. LexiconDetector
  Detector <|.. PatternDetector
  Detector <|.. MetricDetector
  DetectHandler --> Detector : detect()
  Detector ..> DetectContext
  Detector ..> DetectorOutput
```

### 참여 요소와 코드 위치

- 탐지 계약: `Detector` `src/engine/detectors/detector.ts:17`, `DetectContext` `src/engine/detectors/detector.ts:5`, `DetectorOutput` `src/engine/detectors/detector.ts:12`
- 어휘 탐지기: `LexiconDetector` `src/engine/detectors/lexiconDetector.ts:21`, `detect` `src/engine/detectors/lexiconDetector.ts:25`
- 패턴 탐지기: `PatternDetector` `src/engine/detectors/patternDetector.ts:8`, `detect` `src/engine/detectors/patternDetector.ts:16`
- 지표 탐지기: `MetricDetector` `src/engine/detectors/metricDetector.ts:30`, `detect` `src/engine/detectors/metricDetector.ts:33`
- 나머지 탐지기: `AbstractAssertionDetector` `src/engine/detectors/abstractionDetector.ts:68`, `MailFormulaDetector` `src/engine/detectors/mailFormulaDetector.ts:44`, `MetaDiscourseDetector` `src/engine/detectors/metaDetector.ts:44`, `ParagraphUniformityDetector` `src/engine/detectors/paragraphUniformityDetector.ts:10`, `ReportSecondThisDetector` `src/engine/detectors/reportSecondThisDetector.ts:9`, `SequenceMarkerDetector` `src/engine/detectors/sequenceMarkerDetector.ts:10`, `RuleDetector` `src/engine/detectors/ruleDetector.ts:5`
- 호출하는 쪽: `DetectHandler`가 `this.detectors.map((d) => d.detect(detectCtx))`로 모든 탐지기를 실행한다 `src/engine/pipeline.ts:69`. 기본 탐지기 목록은 `defaultDetectors`에 있다 `src/engine/pipeline.ts:169`.

### 전후 비교

엔진을 처음 만든 커밋 `7d5f4ed1`부터 Strategy였다. 탐지기 종류가 하나인 초기 코드였다면 다음처럼 판정 함수 하나에 분기가 늘었을 것이다.

```ts
function detect(kind, ctx) {
  if (kind === 'lexicon') return detectLexicon(ctx);
  if (kind === 'pattern') return detectPattern(ctx);
  return detectMetric(ctx);
}
```

지금은 `DetectHandler`가 탐지기 배열을 순회하므로 `RuleDetector` 같은 사용자 규칙 탐지기도 같은 계약으로 끼워 넣는다.

### 검증

시험: `test/engine.test.ts` › "어휘가 걸리면 장르별 처방·바꿀 때·둘 때가 붙는다"

시험: `test/engine.test.ts` › "문서 단위 경고만 내고 점수에는 넣지 않는다"

### 한계

탐지기마다 본문을 따로 훑는다. 어휘 197개와 패턴 72개가 한 번의 `detect`에서 각자 정규식을 돌리고 지표 탐지기도 문장을 다시 세므로, 탐지기를 추가할수록 같은 글에 대한 순회와 문자열 할당이 늘어난다. 탐지기는 동기 함수라 진행 중 취소나 탐지기별 시간 제한이 없다.

## Chain of Responsibility

### 해결할 문제

검사는 입력 정리, 문단·문장 분리, 탐지기 실행, 마크다운 숨김 구간 제외, 직접 인용 제외, 장르별 규칙 제외, 중복 제거와 문장 부착을 순서대로 거쳐야 한다. 이 단계들이 하나의 함수에 이어져 있으면 중간 단계만 시험하거나 순서를 바꾸기 어렵고, 단계가 늘 때마다 함수가 길어진다.

### 선택 이유

각 단계가 `CheckContext`를 받아 다음 단계로 넘기는 `CheckHandler`가 되면 단계별 책임이 클래스 하나로 분리된다. 하나의 함수에서 조건문으로 단계를 건너뛰는 방식보다 실패·제외 규칙이 어느 단계에서 적용되는지 읽기 쉽고, `buildChain`에서 순서를 한눈에 확인할 수 있다. 단계를 빼거나 바꾸는 일도 사슬 연결 한 줄로 끝난다.

### 구조도

```mermaid
classDiagram
  class CheckHandler {
    -next
    +setNext(handler) CheckHandler
    +handle(ctx) CheckContext
    #process(ctx) CheckContext
  }
  class SanitizeHandler
  class SplitHandler
  class DetectHandler
  class MarkupExclusionHandler
  class QuoteExclusionHandler
  class GenreExclusionHandler
  class MergeHandler
  class CheckContext
  CheckHandler --> CheckHandler : next
  CheckHandler <|-- SanitizeHandler
  CheckHandler <|-- SplitHandler
  CheckHandler <|-- DetectHandler
  CheckHandler <|-- MarkupExclusionHandler
  CheckHandler <|-- QuoteExclusionHandler
  CheckHandler <|-- GenreExclusionHandler
  CheckHandler <|-- MergeHandler
  CheckHandler ..> CheckContext
  DetectHandler --> Detector
```

### 참여 요소와 코드 위치

- 사슬의 뼈대: `CheckHandler` `src/engine/pipeline.ts:32`, `setNext` `src/engine/pipeline.ts:34`, `handle` `src/engine/pipeline.ts:38`, `process` `src/engine/pipeline.ts:42`
- 문맥: `CheckContext` `src/engine/pipeline.ts:22`
- 단계: `SanitizeHandler` `src/engine/pipeline.ts:45`, `SplitHandler` `src/engine/pipeline.ts:51`, `DetectHandler` `src/engine/pipeline.ts:57`, `MarkupExclusionHandler` `src/engine/pipeline.ts:78`, `QuoteExclusionHandler` `src/engine/pipeline.ts:98`, `GenreExclusionHandler` `src/engine/pipeline.ts:117`, `MergeHandler` `src/engine/pipeline.ts:128`
- 호출하는 쪽: `buildChain`이 단계를 순서대로 연결한다 `src/engine/pipeline.ts:157`, `analyze`가 사슬을 실행한다 `src/engine/pipeline.ts:194`.

### 전후 비교

엔진을 처음 만든 커밋 `7d5f4ed1`부터 사슬이었다. 사슬 없이 한 함수로 만들면 다음처럼 단계마다 중간 변수를 이어야 한다.

```ts
function analyze(input, genre) {
  const text = sanitize(input);
  const doc = buildDocument(text);
  let spans = detectAll(doc, genre);
  spans = dropHidden(doc, spans);
  spans = dropQuotes(doc, spans);
  spans = dropGenre(doc, genre, spans);
  return merge(doc, spans);
}
```

사슬에서는 각 단계가 자기 계산만 하고 다음 `handle`에 문맥을 넘긴다. 단계별 시험도 `CheckHandler` 하나를 호출해 확인할 수 있다.

### 검증

시험: `test/engine.test.ts` › "regex_exclude가 앞뒤 12자 안에 있으면 안 걸린다"

시험: `test/engine.test.ts` › "직접 인용 안의 어휘는 세지 않는다"

시험: `test/engine.test.ts` › "같은 규칙의 같은 구간은 하나로 병합된다"

### 한계

`process`가 예외를 던지면 앞 단계에서 만든 문맥째 검사 전체가 멈춘다. 단계가 결과를 보고 뒤 단계를 건너뛰는 장치는 없어, 문서에 마크다운이 없어도 제외 단계들이 모두 실행된다. `SplitHandler`가 만든 `DocumentNode`를 `MergeHandler`가 다시 문장 노드에 스팬을 넣는 식으로 문맥 안의 객체를 바꾸므로, 중간 단계 순서를 바꿀 때 이 부수 효과를 함께 고려해야 한다.

## Composite

### 해결할 문제

검사 결과는 문서 전체의 건수·가중치뿐 아니라 문단별, 문장별로도 같은 값을 묻는다. 문서·문단·문장을 각각 다른 함수로 계산하면 내려가며 합산하는 코드가 중복되고, 새 계층이나 새 집계를 추가할 때 세 곳을 고쳐야 한다.

### 선택 이유

`AnalysisNode`가 `children()`, `spans()`, `count()`, `weight()`를 갖고, 문서와 문단은 `CompositeNode`를 상속해 자식의 합을 계산하며 문장은 잎 노드로 자기 스팬만 센다. 호출하는 쪽은 대상이 문서인지 문단인지 문장인지 묻지 않고 같은 메서드를 부른다. 중첩 `for` 문으로 직접 합산하는 방식보다 트리 깊이가 늘어도 호출부가 바뀌지 않는다.

### 구조도

```mermaid
classDiagram
  class AnalysisNode {
    <<interface>>
    +start
    +end
    +children() AnalysisNode
    +spans() Span
    +count() number
    +weight() number
  }
  class CompositeNode {
    +start
    +end
    +children() AnalysisNode
    +spans() Span
    +count() number
    +weight() number
  }
  class DocumentNode {
    +paragraphs
    +sentences() SentenceNode
    +proseSentences() SentenceNode
    +bodyChars() number
    +sentenceAt(offset) SentenceNode
  }
  class ParagraphNode {
    +sentences
    +children() AnalysisNode
  }
  class SentenceNode {
    +index
    +add(span)
    +children() AnalysisNode
    +spans() Span
    +count() number
    +weight() number
  }
  AnalysisNode <|.. CompositeNode
  AnalysisNode <|.. SentenceNode
  CompositeNode <|-- DocumentNode
  CompositeNode <|-- ParagraphNode
  DocumentNode --> ParagraphNode : children
  ParagraphNode --> SentenceNode : children
```

### 참여 요소와 코드 위치

- 노드 계약: `AnalysisNode` `src/engine/document.ts:4`
- 합성 노드: `CompositeNode` `src/engine/document.ts:13`, `spans` `src/engine/document.ts:19`, `count` `src/engine/document.ts:22`, `weight` `src/engine/document.ts:25`
- 잎과 구체 노드: `SentenceNode` `src/engine/document.ts:30`, `add` `src/engine/document.ts:42`, `ParagraphNode` `src/engine/document.ts:56`, `DocumentNode` `src/engine/document.ts:69`
- 생성: `buildDocument` `src/engine/document.ts:244`
- 호출하는 쪽: 검사 사슬이 `doc.bodyChars()`를 부른다 `src/engine/pipeline.ts:197`. 지표 탐지기는 `ctx.doc.proseSentences()`를 읽는다 `src/engine/detectors/metricDetector.ts:35`. 화면은 `live.doc.sentences()`로 문장별 스팬을 모은다 `src/ui/CheckPage.tsx:52`.

### 전후 비교

엔진을 처음 만든 커밋 `7d5f4ed1`부터 Composite였다. 트리 없이 만든 대안은 문서·문단·문장마다 합계를 따로 계산하는 코드다.

```ts
const docWeight = paragraphs.reduce(
  (sum, p) => sum + p.sentences.reduce((s, x) => s + x.spans.reduce((a, b) => a + b.weight, 0), 0),
  0,
);
```

지금은 `DocumentNode.weight()`나 `ParagraphNode.count()`를 부르면 하위 자식의 값을 같은 규칙으로 합산한다.

### 검증

시험: `test/engine.test.ts` › "걸린 구간이 문장에 붙고 문서·문단이 건수와 가중치를 합산한다"

시험: `test/document.test.ts` › "문장 번호는 문단이 바뀌어도 이어진다"

### 한계

`CompositeNode.count()`와 `weight()`는 호출할 때마다 자식 배열을 다시 순회하고 합산하며 결과를 캐시하지 않는다. 문장 노드의 스팬은 `MergeHandler`가 검사 뒤에 `add`로 넣으므로, 검사 중간에 `weight()`를 읽으면 아직 스팬이 붙지 않은 값이 나온다. 노드 계층은 문서·문단·문장 세 층으로 고정되어 있고 `children()`은 매번 새 배열을 만든다.

## Abstract Factory

### 해결할 문제

장르가 바뀌면 처방 문구 선택, 제외할 규칙, 패턴 최소 횟수와 같은 임계값이 함께 바뀐다. 이 셋이 서로 다른 상수 묶음이나 조건문에 흩어져 있으면, 논문용 제외 정책에는 논문용 처방과 논문용 임계값이 함께 쓰이도록 보장하기 어렵다.

### 선택 이유

`GenreKit`이 한 장르의 처방 선택기·제외 정책·임계값을 만드는 추상 팩토리이고 `ReportKit`, `PaperKit`, `GeneralKit`, `MailKit`이 이를 구현한다. 장르마다 맞는 세 부품이 항상 같은 키트에서 나오므로, 검사 중간에 장르별 `if`를 다시 타지 않아도 된다. 장르를 더할 때는 키트 클래스 하나와 `KITS` 항목 하나를 추가한다. 별도 객체 없이 `switch (genre)`를 반복하는 방식보다 장르별 규칙이 한 커밋·한 파일 영역에 모인다.

### 구조도

```mermaid
classDiagram
  class GenreKit {
    <<interface>>
    +genre
    +createPrescriptionSelector() PrescriptionSelector
    +createExclusionPolicy() ExclusionPolicy
    +createThresholds() Thresholds
  }
  class PrescriptionSelector {
    <<interface>>
    +pick(map) string
  }
  class ExclusionPolicy {
    <<interface>>
    +skips(rule) boolean
  }
  class Thresholds
  class ReportKit
  class PaperKit
  class GeneralKit
  class MailKit
  GenreKit <|.. ReportKit
  GenreKit <|.. PaperKit
  GenreKit <|.. GeneralKit
  GenreKit <|.. MailKit
  GenreKit ..> PrescriptionSelector : creates
  GenreKit ..> ExclusionPolicy : creates
  GenreKit ..> Thresholds : creates
```

### 참여 요소와 코드 위치

- 추상 팩토리와 부품 계약: `GenreKit` `src/engine/genre.ts:24`, `createPrescriptionSelector` `src/engine/genre.ts:26`, `createExclusionPolicy` `src/engine/genre.ts:27`, `createThresholds` `src/engine/genre.ts:28`, `PrescriptionSelector` `src/engine/genre.ts:3`, `ExclusionPolicy` `src/engine/genre.ts:7`, `Thresholds` `src/engine/genre.ts:11`
- 구체 팩토리: `ReportKit` `src/engine/genre.ts:61`, `PaperKit` `src/engine/genre.ts:76`, `GeneralKit` `src/engine/genre.ts:97`, `MailKit` `src/engine/genre.ts:117`
- 부품 구현: `KeyedSelector` `src/engine/genre.ts:44`, `SkipListPolicy` `src/engine/genre.ts:51`
- 선택: `genreKit` `src/engine/genre.ts:137`
- 호출하는 쪽: `analyze`가 `genreKit(genre)`로 키트를 만든다 `src/engine/pipeline.ts:194`. `DetectHandler`가 처방 선택기와 임계값을 만든다 `src/engine/pipeline.ts:66`. `GenreExclusionHandler`가 제외 정책을 만든다 `src/engine/pipeline.ts:119`.

### 전후 비교

엔진을 처음 만든 커밋 `7d5f4ed1`부터 장르 키트였다. 키트 없이 만든 대안은 장르별 분기를 검사기와 탐지기 곳곳에 두는 방식이다.

```ts
const selector = genre === '메일' ? mailSelector : genre === '논문' ? paperSelector : generalSelector;
const policy = genre === '논문' ? paperPolicy : genre === '일반' ? generalPolicy : basePolicy;
const thresholds = genre === '메일' ? mailThresholds : baseThresholds;
```

키트가 있으면 `genreKit(genre)` 한 번으로 세 부품이 같은 장르의 것으로 묶인다.

### 검증

시험: `test/engine.test.ts` › "논문은 A-9를 건너뛰고 일반은 잡는다"

시험: `test/engine.test.ts` › "논문은 A-3 임계값이 4회다"

시험: `test/genreWarningThresholds.test.ts` › "메일 글은 쉼표 든 문장이 70퍼센트를 넘어야 쉼표 비율을 경고한다"

### 한계

`KITS`가 네 장르의 싱글턴 키트를 미리 만들어 두므로 새 장르나 장르별 상태가 생기면 타입 유니언·`KITS`·화면 선택지·보안 규칙 열거를 함께 고쳐야 한다. `Thresholds`는 `BASE_THRESHOLDS`를 펼쳐 만들지만 처방 선택기와 제외 정책은 키트 인스턴스가 공유하며, 장르별 설정이 늘수록 각 키트의 `createThresholds` 안에 규칙 번호를 직접 나열하는 부분이 길어진다.

## Builder

### 해결할 문제

고쳐 쓰기 프롬프트는 대상 AI, 강도, 장르, 보존 규칙, 문서 경고, 고칠 항목, 무시한 지적 수, 원문이 모두 있어야 완성된다. 이 값들을 위치 인자나 큰 객체 하나로 넘기면 순서를 바꾸거나 필수 값을 빠뜨려도 타입상 컴파일될 수 있고, 빠진 프롬프트가 조용히 만들어진다.

### 선택 이유

`PromptBuilder`는 단계별 메서드가 `this`를 반환해 호출을 이어 붙이게 하고, `build()`에서 필수 단계 별칭을 검사해 빠진 것이 있으면 `MissingStepError`를 던진다. 대상·강도·원문 같은 선택 값은 메서드로 명확히 이름을 붙이므로, 긴 인자 목록에서 무엇이 무엇인지 헷갈리지 않는다. 프롬프트를 만드는 모든 호출이 같은 검증을 자동으로 거친다.

### 구조도

```mermaid
classDiagram
  class PromptBuilder {
    -target
    -intensity
    -genre
    -preserveRules
    -warnings
    -items
    -ignoredCount
    -original
    +forTarget(target) PromptBuilder
    +withIntensity(intensity) PromptBuilder
    +inGenre(genre) PromptBuilder
    +preserving(rules) PromptBuilder
    +withWarnings(warnings) PromptBuilder
    +withItems(items) PromptBuilder
    +withIgnoredCount(count) PromptBuilder
    +withOriginal(text) PromptBuilder
    +build() RewritePrompt
  }
  class RewritePrompt {
    +target
    +intensity
    +genre
    +preserveRules
    +warnings
    +items
    +ignoredCount
    +original
  }
  class MissingStepError {
    +missing
  }
  PromptBuilder ..> RewritePrompt : build
  PromptBuilder ..> MissingStepError : throws
```

### 참여 요소와 코드 위치

- 결과 형식: `RewritePrompt` `src/prompt/promptBuilder.ts:39`, `FixItem` `src/prompt/promptBuilder.ts:10`
- 빌더: `PromptBuilder` `src/prompt/promptBuilder.ts:56`, `forTarget` `src/prompt/promptBuilder.ts:66`, `withIntensity` `src/prompt/promptBuilder.ts:70`, `inGenre` `src/prompt/promptBuilder.ts:74`, `preserving` `src/prompt/promptBuilder.ts:78`, `withWarnings` `src/prompt/promptBuilder.ts:82`, `withItems` `src/prompt/promptBuilder.ts:86`, `withIgnoredCount` `src/prompt/promptBuilder.ts:90`, `withOriginal` `src/prompt/promptBuilder.ts:94`, `build` `src/prompt/promptBuilder.ts:99`
- 검증 오류: `MissingStepError` `src/prompt/promptBuilder.ts:50`
- 호출하는 쪽: `rewritePrompt`가 빌더를 단계별로 불러 `build()`한다 `src/prompt/rewritePrompt.ts:17`.

### 전후 비교

프롬프트를 처음 만든 커밋 `d5c51a40`부터 빌더였다. 빌더 없이 같은 값을 넘기면 다음처럼 필수 인자가 빠져도 호출부가 만들어진다.

```ts
function makePrompt(target, intensity, genre, items, original) {
  return { target, intensity, genre, items, original, preserveRules: [], warnings: [], ignoredCount: 0 };
}
```

빌더는 `build()`에서 `대상`, `강도`, `장르`, `보존 규칙`, `고칠 곳`, `원문`을 이름으로 확인하고 빠지면 `MissingStepError`를 던진다.

### 검증

시험: `test/prompt.test.ts` › "필수 단계가 빠지면 build()가 빠진 단계를 담은 오류를 던진다"

시험: `test/prompt.test.ts` › "역할 → 지킬 것 → 고칠 곳 → 출력 형식 → 원문 순서로 조립한다"

### 한계

빌더 필드는 선택 필드로 선언되어 있고 `build()`의 누락 검사에 의존한다. 한 빌더 인스턴스로 여러 번 조립하거나 `build()` 뒤에 필드를 바꾸면 이전 결과와 새 결과가 같은 입력 규칙을 공유하지 않는다. `items` 배열이 비었는지, `preserveRules`가 비었는지 같은 의미 검사는 하지 않는다.

## Template Method

### 해결할 문제

고쳐 쓰기 프롬프트와 검사 보고서는 머리, 항목 목록, 꼬리로 이어지는 같은 골격을 갖지만 대상별 머리·꼬리와 항목 표기 방식은 다르다. 두 출력을 함수로 따로 만들면 머리·항목·꼬리를 잇는 테두리 코드가 중복되고, 한쪽에 빈 목록 처리나 구분선 규칙을 추가할 때 다른 쪽도 따로 고쳐야 한다.

### 선택 이유

`ExportTemplate`이 `render()`에서 `header()`, `items()`, `item()`, `footer()`, `empty()`를 순서대로 부르는 골격을 고정하고, `PromptExport`와 `MarkdownReportExport`가 대상별 부분만 구현한다. 공통 골격이 한 곳에 있어 빈 목록과 조각 사이 구분을 같은 규칙으로 처리한다. 출력마다 조립 순서를 복사하는 방식보다 새 출력 종류를 더할 때 구현할 메서드가 명확하다.

### 구조도

```mermaid
classDiagram
  class ExportTemplate {
    #data
    +render() string
    #header() string
    #items() I
    #item(item, index) string
    #footer() string
    #empty() string
  }
  class PromptExport {
    #header() string
    #items() FixGroup
    #item(group, index) string
    #empty() string
    #footer() string
  }
  class MarkdownReportExport {
    +render() string
    #header() string
    #items() Span
    #item(span) string
    #empty() string
    #footer() string
  }
  class RewritePrompt
  class AnalysisResult
  ExportTemplate <|-- PromptExport
  ExportTemplate <|-- MarkdownReportExport
  PromptExport ..> RewritePrompt
  MarkdownReportExport ..> AnalysisResult
```

### 참여 요소와 코드 위치

- 템플릿: `ExportTemplate` `src/prompt/exportTemplate.ts:11`, `render` `src/prompt/exportTemplate.ts:14`, `header` `src/prompt/exportTemplate.ts:20`, `items` `src/prompt/exportTemplate.ts:21`, `item` `src/prompt/exportTemplate.ts:22`, `footer` `src/prompt/exportTemplate.ts:23`, `empty` `src/prompt/exportTemplate.ts:24`
- 구체 템플릿: `PromptExport` `src/prompt/exportTemplate.ts:91`, `MarkdownReportExport` `src/prompt/exportTemplate.ts:157`
- 대상별 머리·꼬리: `TARGET_FRAMES` `src/prompt/exportTemplate.ts:35`
- 호출하는 쪽: `rewritePrompt`가 `new PromptExport(spec).render()`로 프롬프트를 만든다 `src/prompt/rewritePrompt.ts:27`. `ReportDownload`가 `new MarkdownReportExport(result, meta, ignored).render()`로 보고서를 만든다 `src/ui/ReportDownload.tsx:20`.

### 전후 비교

내보내기 템플릿을 처음 만든 커밋 `d5c51a40`부터 Template Method였다. 템플릿 없이 만들면 아래처럼 두 출력이 골격을 각자 반복한다.

```ts
function renderPrompt(p) {
  const body = p.items.map(itemLine).join('\n');
  return [promptHeader(p), body || promptEmpty(p), promptFooter(p)].filter(Boolean).join('\n\n');
}
function renderReport(r) {
  const body = r.spans.map(reportRow).join('\n');
  return reportHeader(r) + '\n' + (body || reportEmpty());
}
```

지금은 `ExportTemplate.render()`의 골격을 두 클래스가 함께 쓰고, 차이는 하위 클래스의 머리·항목·꼬리에만 있다.

### 검증

시험: `test/prompt.test.ts` › "같은 골격(머리 → 항목 → 꼬리)으로 표를 만든다"

시험: `test/prompt.test.ts` › "대상별로 머리·꼬리만 다르다: Claude는 원문을 XML 태그로 감싼다"

### 한계

`MarkdownReportExport`는 부모의 `render()`를 쓰지 않고 자기 `render()`를 다시 구현해 구분선 결합 방식을 바꾼다. 그래서 골격 변경이 두 `render`에 모두 반영되는지 따로 확인해야 한다. `ExportTemplate`의 `items` 반환 타입은 제네릭이지만 렌더링 중 오류 처리나 비동기 출력은 지원하지 않는다.

## Adapter

### 해결할 문제

원본 어휘 자료는 `third_party/im-not-ai/lexicon.json`의 항목 모양이고, 패턴 정의는 `PatternSpec` 모양이며, 사용자 규칙은 화면에서 입력한 정규식과 처방으로 만들어진다. 탐지기는 이 세 가지 출처의 필드 이름을 모두 알 필요가 없고, 어느 하나의 원천 형식이 바뀔 때 탐지기까지 고치면 안 된다.

### 선택 이유

`LexiconRuleAdapter`와 `TaxonomyRuleAdapter`가 각자 원천 객체를 내부 `Rule` 계약으로 바꾸고, 탐지기는 `Rule.find(text)`만 부른다. 원천 형식을 탐지기마다 직접 읽으면 어휘 항목의 `headword`, `how`, `regex_exclude` 같은 필드와 패턴 정의의 `regex`, `severity`를 탐지기 코드가 각각 알아야 한다. Adapter를 두면 원본 데이터 형식이 바뀌어도 변환 클래스 한 곳만 고치면 되고, 사용자 규칙도 같은 `Rule`로 합쳐진다.

### 구조도

```mermaid
classDiagram
  class Rule {
    <<interface>>
    +id
    +source
    +name
    +severity
    +tier
    +prescription
    +skipGenres
    +restore
    +find(text) MatchRange
  }
  class LexiconRuleAdapter {
    +toRule() Rule
  }
  class TaxonomyRuleAdapter {
    +toRule() Rule
  }
  class LexiconDetector {
    +detect(ctx) DetectorOutput
  }
  class PatternDetector {
    +detect(ctx) DetectorOutput
  }
  LexiconRuleAdapter ..> Rule : creates
  TaxonomyRuleAdapter ..> Rule : creates
  LexiconDetector --> Rule : find()
  PatternDetector --> Rule : find()
```

### 참여 요소와 코드 위치

- 대상 계약: `Rule` `src/engine/types.ts:11`, `find` `src/engine/types.ts:22`
- 어휘 어댑터: `LexiconRuleAdapter` `src/engine/rules/lexiconAdapter.ts:40`, `toRule` `src/engine/rules/lexiconAdapter.ts:43`, `loadLexiconRules` `src/engine/rules/lexiconAdapter.ts:183`
- 패턴 어댑터: `TaxonomyRuleAdapter` `src/engine/rules/patternAdapter.ts:16`, `toRule` `src/engine/rules/patternAdapter.ts:19`
- 호출하는 쪽: `PatternDetector` 생성자가 패턴 정의마다 `new TaxonomyRuleAdapter(pattern).toRule()`을 부른다 `src/engine/detectors/patternDetector.ts:13`. `loadLexiconRules`가 lexicon 항목마다 `new LexiconRuleAdapter(validateLexiconEntry(e)).toRule()`을 부른다 `src/engine/rules/lexiconAdapter.ts:184`. 전후 비교의 복원 규칙도 어댑터로 만든다 `src/compare/engineCompare.ts:6`.

### 전후 비교

엔진을 처음 만든 커밋 `7d5f4ed1`부터 어댑터였다. 원본 형식을 탐지기가 직접 읽으면 다음처럼 원천마다 다른 분기가 탐지기 안에 들어간다.

```ts
function findFromSource(entry) {
  if (entry.headword) return entry.regex.exec(text);
  if (entry.severity) return new RegExp(entry.regex).exec(text);
  return new RegExp(entry.pattern).exec(text);
}
```

지금은 어댑터가 원천 필드를 `name`, `prescription`, `skipGenres`, `find`로 바꿔 두므로 `LexiconDetector`와 `PatternDetector`, 사용자 규칙 탐지기가 같은 `Rule` 타입만 다룬다.

### 검증

시험: `test/lexicon.test.ts` › "원본 lexicon 항목은 197개다"

시험: `test/patternAdapterGuards.test.ts` › "정상 명세의 규칙은 그대로 걸린다"

시험: `test/engine.test.ts` › "어휘가 걸리면 장르별 처방·바꿀 때·둘 때가 붙는다"

### 한계

패턴 탐지기는 변환된 `Rule`과 원래 `PatternSpec`을 둘 다 들고 있다. `PatternSpec`의 `scope`, `positionFrom`, `requiresSentenceStart`, `escalatingSeverity`, `maxCount` 같은 값은 어댑터의 `Rule`에 담기지 않아 `PatternDetector`가 `p`를 직접 읽는다. 어휘 어댑터 안에는 `L-53`의 논문 용어 정의 예외처럼 특정 규칙 번호를 아는 분기도 남아 있다. 깨진 원천 항목은 어댑터가 빈 규칙으로 바꿀 수 있어, 상위 검증 없이 넘어가면 조용히 걸리지 않는 규칙이 된다.

## Observer

### 해결할 문제

검사 화면의 여러 부분이 같은 분석 상태를 본다. 입력 글이 바뀌면 결과가 낡았는지 표시해야 하고, 검사 결과가 바뀌면 점수 카드·형광펜·걸린 항목·프롬프트 미리보기·초안 저장기가 함께 갱신되어야 한다. 화면 컴포넌트가 서로를 직접 호출하면 상태 변경 지점마다 모든 화면 부품을 호출하는 코드가 필요하다.

### 선택 이유

`AnalysisStore`가 상태를 들고 `subscribe`로 등록한 구독자에게 상태가 바뀔 때마다 알린다. 화면은 `useSyncExternalStore(store.subscribe, store.getState)`로 구독하고, 초안 저장기는 `store.subscribe`로 변경을 듣는다. React 상태를 부품마다 나누고 props로 내리는 방식보다 상태 규칙이 React 밖의 한 클래스에 모이고, 새 구독자가 생겨도 상태 변경 코드가 늘지 않는다.

### 구조도

```mermaid
classDiagram
  class AnalysisState {
    +text
    +genre
    +target
    +intensity
    +result
    +stale
    +ignored
    +revised
    +comparison
    +customRules
    +canUndo
    +restoredDraft
  }
  class AnalysisStore {
    -state
    -listeners
    -analysisRun
    +history
    +getState() AnalysisState
    +subscribe(listener) function
    -set(patch)
    +setText(text)
    +check()
    +recheck(text, genre)
    +setIgnored(ignored)
    +compareRevised()
  }
  AnalysisStore ..> AnalysisState : holds
```

### 참여 요소와 코드 위치

- 상태: `AnalysisState` `src/state/analysisStore.ts:50`
- 주체: `AnalysisStore` `src/state/analysisStore.ts:69`, `getState` `src/state/analysisStore.ts:95`, `subscribe` `src/state/analysisStore.ts:97`, `set` `src/state/analysisStore.ts:103`
- 알림과 구독 해제: 구독자 집합을 두고 상태를 바꾼 뒤 각 리스너를 부른다 `src/state/analysisStore.ts:105`. `subscribe`는 해제 함수를 돌려준다 `src/state/analysisStore.ts:100`.
- 호출하는 쪽: `useAnalysisState`가 React의 `useSyncExternalStore`로 구독한다 `src/state/useAnalysisStore.ts:14`. `useDraftAutosave`가 `store.subscribe`로 초안 저장을 예약한다 `src/state/useDraftAutosave.ts:11`. 응용 시작점은 `new AnalysisStore(...)`로 저장소를 만든다 `src/main.tsx:23`.

### 전후 비교

화면 상태 저장소를 처음 만든 커밋 `29095a04`부터 Observer였다. 구독 없이 만든 대안은 상태를 가진 부모 컴포넌트가 자식에게 값을 내리고, 상태를 바꾸는 함수가 관련 컴포넌트를 차례로 갱신하는 모양이다.

```tsx
function onTextChanged(text) {
  setText(text);
  setStale(result !== null);
  saveDraftSoon();
  resetComparison();
}
```

지금은 `AnalysisStore.setText`나 `check`가 새 상태를 만들고 등록된 모든 리스너에게 알리므로, 화면 부품은 자기 구독만 유지한다. `AuthStore`도 같은 방식으로 `subscribe`와 리스너 집합을 쓴다.

### 검증

시험: `test/store.test.ts` › "구독자에게 상태 변경을 알리고 구독 해제 뒤에는 알리지 않는다"

시험: `test/store.test.ts` › "검사한 뒤 원문이 바뀌면 결과를 낡음으로 표시하고, 같아지면 되돌린다"

### 한계

`set`은 호출될 때마다 새 상태 객체를 만들고 모든 리스너를 동기적으로 부른다. 입력 한 글자마다 `setText`가 호출되므로 구독자 수만큼 알림이 즉시 발생하고, 렌더링을 묶는 배치 처리는 React에 맡긴다. 리스너 하나가 던진 예외를 삼키므로 화면 갱신 오류가 조용히 사라질 수 있다. 상태가 깊은 객체를 공유하므로 중첩 값 변경은 구독자에게 새 참조로 보이지 않는다.

## Command

### 해결할 문제

걸린 항목을 무시하고 되살리는 조작은 한 단계씩 되돌릴 수 있어야 한다. 되돌리기를 화면마다 직접 구현하면 무시 집합을 바꾸기 전에 이전 집합을 어디에 얼마나 저장할지, 어떤 조작이 기록에 남고 실행 중 실패한 조작은 어떻게 처리할지가 흩어진다.

### 선택 이유

`Command`가 `execute`와 `undo`를 갖고 `ToggleIgnoreCommand`, `RestoreAllIgnoresCommand`가 상태 변경을 캡슐화한다. `CommandHistory.run`이 명령을 실행하고 성공한 것만 기록하며, `undo`가 마지막 명령을 되돌린다. 무시 집합의 이전 값을 배열에 저장하는 대신 조작 객체가 자기 되돌리기를 알기 때문에 `모두 되살리기`처럼 한 번에 여러 항목을 바꾸는 조작도 같은 역사에 쌓인다.

### 구조도

```mermaid
classDiagram
  class Command {
    <<interface>>
    +execute() void
    +undo() void
  }
  class ToggleIgnoreCommand {
    -store
    -key
    +execute() void
    +undo() void
    -flip() void
  }
  class RestoreAllIgnoresCommand {
    -before
    +execute() void
    +undo() void
  }
  class CommandHistory {
    -done
    +run(command) void
    +undo() void
    +canUndo() boolean
    +clear() void
  }
  Command <|.. ToggleIgnoreCommand
  Command <|.. RestoreAllIgnoresCommand
  CommandHistory --> Command : records
  ToggleIgnoreCommand --> AnalysisStore : setIgnored
```

### 참여 요소와 코드 위치

- 명령 계약: `Command` `src/state/commands.ts:3`
- 명령: `ToggleIgnoreCommand` `src/state/commands.ts:8`, `execute` `src/state/commands.ts:20`, `undo` `src/state/commands.ts:23`, `RestoreAllIgnoresCommand` `src/state/commands.ts:28`
- 기록기: `CommandHistory` `src/state/commands.ts:44`, `run` `src/state/commands.ts:46`, `undo` `src/state/commands.ts:55`, `canUndo` `src/state/commands.ts:58`, `clear` `src/state/commands.ts:61`
- 상태 저장소의 역사: `AnalysisStore.history` `src/state/analysisStore.ts:73`
- 호출하는 쪽: `HitList`가 `store.history.run(new ToggleIgnoreCommand(store, entry.key))`를 부른다 `src/ui/HitList.tsx:98`. `IgnoredHits`가 되돌리기와 모두 되살리기를 실행한다 `src/ui/IgnoredHits.tsx:30`. 검사 화면의 되돌리기 단추는 `store.history.undo()`를 부른다 `src/ui/CheckPage.tsx:118`.

### 전후 비교

상태 저장소와 함께 처음 만든 커밋 `29095a04`부터 Command였다. 명령 객체 없이 만든 대안은 무시 집합의 스냅샷을 배열에 쌓고 변경 함수마다 그 배열을 직접 다루는 코드다.

```ts
const undoStack = [];
function toggleIgnore(key) {
  undoStack.push(new Set(state.ignored));
  const next = new Set(state.ignored);
  next.has(key) ? next.delete(key) : next.add(key);
  setIgnored(next);
}
```

지금은 조작마다 `execute`와 `undo`가 있고 `CommandHistory`가 실행 성공 여부와 기록을 함께 관리한다.

### 검증

시험: `test/store.test.ts` › "무시 명령은 되돌릴 수 있다"

시험: `test/store.test.ts` › "모두 되살리기도 되돌리기로 무시를 그대로 되돌린다"

시험: `test/ignoreCommandGuards.test.ts` › "실행에 실패한 명령은 되돌리기 기록에 남지 않는다"

### 한계

`CommandHistory`에는 다시 실행(redo)과 명령 이름·시각이 없다. 검사나 규칙 변경이 일어나면 `history.clear()`로 역사를 통째로 비우므로 이전 조작을 되돌릴 수 없다. `undo`는 `done.pop()`으로 기록을 먼저 꺼낸 뒤 `undo()`를 부르므로 되돌리기 자체가 예외를 던지면 그 명령은 기록에서 사라진 상태가 된다. 명령은 `AnalysisStore`를 직접 참조해 다른 상태 저장소에는 그대로 쓰기 어렵다.

## Facade

### 해결할 문제

화면과 저장소는 Firebase SDK의 초기화, 에뮬레이터 연결, 인증 오류 코드 번역, 지연 로딩을 알 필요가 없다. 각 화면이 `getAuth`, `getFirestore`, `signInWithEmailAndPassword`를 직접 부르면 SDK 초기화 설정과 오류 처리 코드가 화면마다 흩어지고, 에뮬레이터 설정이 바뀔 때 여러 파일을 고쳐야 한다.

### 선택 이유

`FirebaseFacade`가 가입·로그인·로그아웃·재인증·비밀번호 변경·계정 삭제·이메일 인증·비밀번호 재설정·인증 상태 구독을 한 인터페이스로 제공하고, Firestore 연결도 `database()`로 감춘다. SDK 모듈은 실제로 쓸 때 동적 import로 불러오므로 첫 화면이 인증과 저장소 코드를 다 받지 않는다. 화면은 Firebase 함수 이름 대신 `AuthStore`나 저장소를 통해 같은 동작을 부르고, SDK 오류는 `AuthError`와 `CheckStoreError`로 번역된다.

### 구조도

```mermaid
classDiagram
  class FirebaseFacade {
    -instance
    -databaseInstance
    -settings
    +signUp(email, password) AuthUser
    +signIn(email, password) AuthUser
    +signOut() void
    +reauthenticate(email, password) void
    +updatePassword(password) void
    +deleteCurrentUser() void
    +sendEmailVerification() void
    +reloadCurrentUser() AuthUser
    +sendPasswordReset(email) void
    +database() Firestore
    +onAuthChanged(callback) function
    +currentUser() AuthUser
  }
  class FirebaseServices {
    +auth
    +signUp(email, password) AuthUser
    +signIn(email, password) AuthUser
    +onAuthChanged(callback) function
  }
  class AuthStore {
    -state
    -listeners
    +getState() AuthState
    +subscribe(listener) function
    +signIn(email, password) AuthUser
    +signUp(email, password) AuthUser
    +signOut() void
  }
  class FirestoreCheckRepository {
    -facade
    +database() Firestore
  }
  AuthStore --> FirebaseFacade : uses
  FirestoreCheckRepository --> FirebaseFacade : database()
  FirebaseFacade ..> FirebaseServices : lazily loads
```

### 참여 요소와 코드 위치

- 파사드: `FirebaseFacade` `src/firebase/facade.ts:18`, `signUp` `src/firebase/facade.ts:27`, `signIn` `src/firebase/facade.ts:32`, `signOut` `src/firebase/facade.ts:36`, `reauthenticate` `src/firebase/facade.ts:40`, `updatePassword` `src/firebase/facade.ts:44`, `deleteCurrentUser` `src/firebase/facade.ts:49`, `sendEmailVerification` `src/firebase/facade.ts:53`, `reloadCurrentUser` `src/firebase/facade.ts:57`, `sendPasswordReset` `src/firebase/facade.ts:61`, `database` `src/firebase/facade.ts:65`, `onAuthChanged` `src/firebase/facade.ts:75`, `currentUser` `src/firebase/facade.ts:108`, `services` `src/firebase/facade.ts:112`
- SDK 연결: `FirebaseServices` `src/firebase/services.ts:46`
- 파사드를 쓰는 쪽: `AuthStore`가 생성자에서 `facade.onAuthChanged`를 구독하고 로그인·가입·로그아웃을 위임한다 `src/auth/authStore.ts:19`. `AuthStore.signIn`이 `this.facade.signIn`을 부른다 `src/auth/authStore.ts:33`.
- 저장소도 Firestore 연결만 파사드에서 받는다: `FirestoreCheckRepository.database` `src/firebase/firestoreCheckRepository.ts:182`. 응용 시작점이 `new FirebaseFacade()`를 만든다 `src/main.tsx:37`.

### 전후 비교

인증 파사드를 처음 만든 커밋 `3347ba65`부터 Facade였다. 파사드 없이 화면이 SDK를 직접 부르면 다음처럼 각 화면에 초기화와 오류 번역이 들어간다.

```ts
const auth = getAuth(firebaseApp(settings));
const credential = await signInWithEmailAndPassword(auth, email, password)
  .catch((error) => { throw new AuthError(error.code); });
```

지금은 `FirebaseFacade`가 같은 일을 한 곳에서 하고, `AuthStore`는 `facade.signIn`만 호출한다. 파사드 안의 SDK import는 `4379f5b6`에서 동적 import로 바꿔 첫 화면 비용을 줄였다.

### 검증

시험: `test/facadeGuards.test.ts` › "연결이 되면 같은 연결을 다시 쓴다"

시험: `test/facadeGuards.test.ts` › "한가한 콜백 전에는 인증 묶음을 부르지 않고 해지하면 취소한다"

시험: `test/firestoreSplit.test.ts` › "에뮬레이터를 쓰면 파이어스토어도 에뮬레이터에 붙인다"

### 한계

`FirebaseFacade`는 인터페이스가 아닌 구체 클래스이고 내부 서비스 생성이 `import('./services')`에 묶여 있어, 실제 SDK 없이 가짜 파사드로 바꾸려면 별도 주입 경로가 필요하다. 인증 호출만 파사드에 모여 있고 Firestore CRUD는 각 저장소 구현이 `firebase/firestore`를 직접 동적 import해 수행하므로, 저장소 구현은 여전히 SDK 함수 모양을 안다. `database()`는 Firestore 인스턴스를 그대로 돌려주어 파사드가 저장소 접근을 감싸지는 않는다.

## Repository

### 해결할 문제

검사 기록 화면은 목록·상세·수정·보관·삭제·2차 비교 회차·계정 삭제 시 일괄 정리를 모두 필요로 한다. 화면이 Firestore 경로와 `getDocs`, `updateDoc`, `writeBatch`를 직접 다루면 문서 경로, 서버 시각, 오류 코드, 저장 형식 변환이 화면마다 반복되고, 나중에 저장 방식을 바꾸기 어렵다.

### 선택 이유

`CheckRepository`가 기록과 회차에 필요한 연산을 인터페이스로 정하고 `FirestoreCheckRepository`가 구현한다. 화면은 `useCheckRepository()`로 주입받은 인터페이스만 부르고 Firestore 경로나 SDK를 모른다. Firestore 구현은 `checkModel`의 `normalizeDraft`, `fromStored`, `summarize`로 화면 모델과 저장 형식을 변환하고 오류를 `CheckStoreError`로 번역한다. 프로필과 규칙도 각각 `ProfileRepository`, `RuleSetRepository`와 Firestore 구현으로 같은 분리를 따른다.

### 구조도

```mermaid
classDiagram
  class CheckRepository {
    <<interface>>
    +create(uid, draft) CheckRecord
    +list(uid) CheckSummary
    +get(uid, id) CheckRecord
    +update(uid, id, edit) CheckRecord
    +archive(uid, id) CheckRecord
    +remove(uid, id) void
    +saveRound(uid, checkId, draft) ComparisonRound
    +listRounds(uid, checkId) ComparisonRound
    +removeRound(uid, checkId, roundId) void
    +removeAll(uid) void
  }
  class FirestoreCheckRepository {
    -facade
    +create(uid, draft) CheckRecord
    +list(uid) CheckSummary
    +get(uid, id) CheckRecord
    +update(uid, id, edit) CheckRecord
    +archive(uid, id) CheckRecord
    +remove(uid, id) void
    +saveRound(uid, checkId, draft) ComparisonRound
    +listRounds(uid, checkId) ComparisonRound
    +removeRound(uid, checkId, roundId) void
    +removeAll(uid) void
  }
  class CheckRecord
  class CheckSummary
  class ComparisonRound
  CheckRepository <|.. FirestoreCheckRepository
  FirestoreCheckRepository ..> CheckRecord : returns
  FirestoreCheckRepository ..> CheckSummary : returns
  FirestoreCheckRepository ..> ComparisonRound : returns
```

### 참여 요소와 코드 위치

- 저장소 계약: `CheckRepository` `src/history/checkRepository.ts:5`
- Firestore 구현: `FirestoreCheckRepository` `src/firebase/firestoreCheckRepository.ts:45`, `create` `src/firebase/firestoreCheckRepository.ts:53`, `list` `src/firebase/firestoreCheckRepository.ts:67`, `get` `src/firebase/firestoreCheckRepository.ts:79`, `update` `src/firebase/firestoreCheckRepository.ts:88`, `archive` `src/firebase/firestoreCheckRepository.ts:99`, `remove` `src/firebase/firestoreCheckRepository.ts:109`, `saveRound` `src/firebase/firestoreCheckRepository.ts:117`, `listRounds` `src/firebase/firestoreCheckRepository.ts:132`, `removeRound` `src/firebase/firestoreCheckRepository.ts:141`, `removeAll` `src/firebase/firestoreCheckRepository.ts:149`
- 저장 형식 변환: `normalizeDraft` `src/history/checkModel.ts:147`, `fromStored` `src/history/checkModel.ts:197`, `summarize` `src/history/checkModel.ts:231`
- 같은 계열 저장소: `ProfileRepository` `src/profile/profileRepository.ts:3`, `FirestoreProfileRepository` `src/firebase/firestoreProfileRepository.ts:31`, `RuleSetRepository` `src/rules/ruleSetRepository.ts:8`, `FirestoreRuleSetRepository` `src/firebase/firestoreRuleSetRepository.ts:34`
- 호출하는 쪽: 응용 시작점이 `new FirestoreCheckRepository(facade)`를 만들고 `CheckRepositoryContext`로 제공한다 `src/main.tsx:39`, `src/main.tsx:46`. 저장 화면은 `useCheckRepository()`를 쓴다 `src/ui/SavePanel.tsx:18`. 목록 화면은 같은 훅으로 기록을 읽는다 `src/ui/MePage.tsx:32`. 상세 화면은 회차와 수정·삭제에 같은 훅을 쓴다 `src/ui/CheckDetailPage.tsx:39`.

### 전후 비교

기록 저장소를 처음 만든 커밋 `9374ca39`부터 Repository였다. 저장소 없이 화면에서 직접 Firestore를 부르면 다음처럼 경로·변환·오류 처리 코드를 화면마다 반복한다.

```ts
async function saveRecord(uid, draft) {
  const db = await facade.database();
  const ref = await addDoc(collection(db, 'users', uid, 'checks'), {
    ...draft, archived: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return getRecordSafely(uid, ref.id);
}
```

지금은 `FirestoreCheckRepository.create`가 같은 일을 하고 화면은 `repository.create(uid, draft)`만 부른다.

### 검증

시험: `test/emu/checks.test.ts` › "만든 기록을 get으로 그대로 읽는다"

시험: `test/emu/checks.test.ts` › "다른 사용자의 기록 경로는 권한 오류로 거절한다"

시험: `test/checkModel.test.ts` › "왕복해도 값이 그대로다"

### 한계

저장소 메서드가 현재 로그인 사용자의 uid를 스스로 구하지 않고 호출자에서 받으므로, 잘못된 uid를 넘기면 Firestore 보안 규칙이 거절할 때까지 요청이 나간다. 검증 규칙이 `checkModel`과 `firestore.rules` 두 곳에 있어 필드 조건이 어긋날 수 있고, `CheckRepository` 하나에 기록과 회차 두 문서 종류의 메서드가 함께 들어 있다. Firestore 구현은 왼쪽 조인 같은 복합 조회를 하지 않고 목록 정렬·쪽 나누기·집계를 클라이언트에서 처리한다.
