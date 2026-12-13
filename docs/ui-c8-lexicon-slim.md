# 빌드에서 어휘 시험 필드 빼기

어휘 원본(`third_party/im-not-ai/lexicon.json`) 366,752바이트에는 검사 실행이 읽지 않는 필드가 있다. `test_detect_pos`·`test_detect_neg`·`regex_detect`·`regex_detect_exclude` 네 필드와 `meta`가 그것이다. 이 필드들은 `src`와 `test` 어디에서도 읽지 않으며, 실행 필드 검증(`validateLexiconEntry`)의 대상도 아니다. 그런데도 원본 JSON 전체가 첫 화면 묶음에 들어가 방문자가 받을 코드에 포함됐다.

빌드 전용 플러그인(`lexicon-slim`, `vite.config.ts`)이 빌드할 때만 이 필드와 `meta`를 빼고 `{entries}`만 남긴다. 개발 서버와 시험은 원본 JSON을 그대로 읽으므로 검증과 원본 예문 시험은 변하지 않는다. 슬림한 사본은 284,946바이트로 원본보다 81,806바이트 줄고, gzip으로는 66,297바이트에서 48,919바이트로 17,378바이트 준다.

확인: `test/lexiconSlimBuild.test.ts` 2건이 시험 필드 제거와 실제 원본의 실행 필드 유지를 고정한다. 빌드 산출물의 첫 화면 묶음 크기는 커밋 설명의 전후 수치를 따른다.
