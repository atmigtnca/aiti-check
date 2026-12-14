import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { fixItemsFrom } from '../src/prompt/promptBuilder';
import { HIT_DIGEST_CHAR_MAX, hitDigest } from '../src/prompt/hitDigest';
import { ruleBriefs } from '../src/prompt/ruleBrief';

const SENTENCES = [
  '이는 매우 중요한 혁신적인 접근이라고 할 수 있습니다.',
  '데이터가 현대 사회의 필수 요소로 꼽히고 있습니다.',
  '이 과정에서 다양한 관점을 종합적으로 검토해야 합니다.',
  '결론적으로 앞으로의 전망은 밝을 것으로 기대됩니다.',
  '많은 전문가들이 이 견해에 동의하고 있다고 볼 수 있습니다.',
  '새로운 시대가 열리고 있습니다. 우리 모두 함께 나아가야 합니다.',
  '이 정책은 긍정적인 영향을 미칠 것입니다.',
  '혁신은 미래를 여는 열쇠입니다.',
];

const longText = (count: number): string =>
  Array.from({ length: count }, (_, i) => `${SENTENCES[i % SENTENCES.length]} (${i}번째 기록) 2024년 ${i}건`).join(' ');

describe('긴 글 걸린 항목 복사문 상한', () => {
  it('짧은 글 복사문은 문장별 목록을 그대로 둔다', () => {
    const result = analyze('결론적으로 좋다. 이 문제에 있어 중요하다.', '일반');
    const digest = hitDigest(result);
    expect(digest.length).toBeLessThanOrEqual(HIT_DIGEST_CHAR_MAX);
    expect(digest).not.toContain('규칙으로 묶었습니다');
    expect(digest).toContain('문장 ');
  });

  it('긴 글 복사문은 상한을 넘지 않고 규칙별 처방을 모두 남긴다', () => {
    const result = analyze(longText(260), '일반');
    const digest = hitDigest(result);
    expect(digest.length).toBeLessThanOrEqual(HIT_DIGEST_CHAR_MAX);
    expect(digest).toContain('가지로 묶었습니다');
    for (const brief of ruleBriefs(fixItemsFrom(result))) {
      expect(digest, brief.ruleId).toContain(brief.ruleName);
      for (const prescription of brief.prescriptions) {
        expect(digest, `${brief.ruleId} 처방`).toContain(prescription);
      }
    }
  });

  it('긴 글 복사문 머리 건수와 문서 경고를 그대로 적는다', () => {
    const result = analyze(longText(260), '일반');
    const digest = hitDigest(result);
    expect(digest.split('\n')[0]).toContain(`걸린 곳 ${result.spans.length}개`);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(digest).toContain('문서 경고');
    for (const warning of result.warnings) {
      expect(digest, warning.id).toContain(warning.name);
    }
  });

  it('20,000자 안팎 긴 글도 상한 아래로 묶인다', () => {
    const text = longText(400);
    expect(text.length).toBeGreaterThan(19_000);
    const result = analyze(text, '일반');
    const digest = hitDigest(result);
    expect(digest.length).toBeLessThanOrEqual(HIT_DIGEST_CHAR_MAX);
    expect(digest).toContain('가지로 묶었습니다');
  });
});
