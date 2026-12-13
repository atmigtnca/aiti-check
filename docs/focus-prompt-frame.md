# 문장 하나 고치기 프롬프트의 대상 틀

먼저 고칠 문장 한 곳을 고치는 프롬프트(`src/prompt/focusPrompt.ts`)는 전체 글 프롬프트와 같은 대상 틀을 쓴다.

- Claude는 머리에서 원문이 `original` 태그 안에 있다고 말하므로, 문장도 `<original>` 태그로 감싼다. 출력은 고친 문장을 `<revised>` 태그 안에, 바꾼 이유 한 줄은 태그 밖에 적게 한다.
- ChatGPT·Gemini·기타는 문장을 `[원문]` 아래 두고 태그 틀을 쓰지 않는다.
- 대상과 무관하게 강도 줄, 지킬 것, 고칠 곳의 표현과 처방, 무시한 지적 수는 그대로 실린다.

## 확인

- `test/focusPrompt.test.ts`의 "Claude 문장 프롬프트는 문장을 original 태그로 감싸고 고친 문장을 revised 태그로 받는다"와 "Claude가 아닌 대상의 문장 프롬프트는 태그 틀을 쓰지 않는다".
- `e2e/focus-prompt.spec.ts`가 Claude 미리보기에서 감싼 문장과 출력 지시를 확인한다.
