import { describe, expect, it } from 'vitest';
import { PREVIEW_HITS_MAX, PREVIEW_SCAN_MAX, exampleMatches, exampleVerdicts, previewRule } from '../src/rules/rulePreview';

describe('내 규칙 미리 보기', () => {
  it('정규식이 비면 아무것도 세지 않는다', () => {
    expect(previewRule('   ', '또한, 이 결과는 중요하다.')).toEqual({ status: 'idle' });
  });

  it('정규식이 올바르지 않으면 이유를 돌려준다', () => {
    const preview = previewRule('또한(', '또한, 이 결과는 중요하다.');
    expect(preview.status).toBe('invalid');
    if (preview.status === 'invalid') expect(preview.message).toContain('정규식이 올바르지 않습니다');
  });

  it('지금 글에서 걸린 횟수와 문장 조각을 보여 준다', () => {
    const text = '또한, 이 결과는 중요하다. 근거도 분명하다. 또한, 다음 문장도 중요하다.';
    const preview = previewRule('또한,', text);
    expect(preview.status).toBe('ready');
    if (preview.status !== 'ready') return;
    expect(preview.total).toBe(2);
    expect(preview.capped).toBe(false);
    expect(preview.hits).toHaveLength(2);
    expect(preview.hits[0].excerpt).toContain('또한, 이 결과는 중요하다');
    expect(preview.hits[1].excerpt).toContain('또한, 다음 문장도 중요하다');
  });

  it('걸린 곳이 많아도 정해진 곳까지만 세고 그 사실을 알린다', () => {
    const preview = previewRule('가,', '가, '.repeat(PREVIEW_SCAN_MAX + 30));
    expect(preview.status).toBe('ready');
    if (preview.status !== 'ready') return;
    expect(preview.total).toBe(PREVIEW_SCAN_MAX);
    expect(preview.capped).toBe(true);
    expect(preview.hits).toHaveLength(PREVIEW_HITS_MAX);
  });

  it('빈 패턴이 아닌데 글에 걸린 곳이 없으면 0곳이다', () => {
    const preview = previewRule('또한,', '이 문장에는 접속 부사가 없다.');
    expect(preview).toMatchObject({ status: 'ready', total: 0, capped: false, hits: [] });
  });

  it('예문이 규칙에 맞는지 저장 전에 알려 준다', () => {
    expect(exampleVerdicts('또한,', '또한, 이 결과는 중요하다.', '그러나 결과는 중요하다.')).toEqual({
      good: 'matches',
      bad: 'clean',
    });
    expect(exampleVerdicts('또한,', '이 문장에는 규칙이 없다.', '또한, 이것도 걸린다.')).toEqual({
      good: 'clean',
      bad: 'matches',
    });
    expect(exampleVerdicts('또한,', '', '  ')).toEqual({ good: 'empty', bad: 'empty' });
    expect(exampleVerdicts('또한(', '또한, 이 결과는 중요하다.', '그러나 결과는 중요하다.')).toEqual({
      good: 'invalid',
      bad: 'invalid',
    });
  });

  it('이만 자 글에서도 미리 보기가 입력을 붙잡지 않는다', () => {
    const text = '또한, 이 결과는 중요하다. '.repeat(5000);
    const started = performance.now();
    const preview = previewRule('또한,', text);
    const elapsed = performance.now() - started;
    expect(preview.status).toBe('ready');
    expect(elapsed).toBeLessThan(250);
  });
});

describe('예문에 걸린 글자', () => {
  it('걸린 글자와 횟수를 함께 돌려준다', () => {
    expect(exampleMatches('또한,', '또한, 이 결과는 중요하다. 또한, 다음도 그렇다.')).toEqual({
      count: 2,
      texts: ['또한,'],
    });
    expect(exampleMatches('또한,', '그러나 결과는 중요하다.')).toEqual({ count: 0, texts: [] });
  });

  it('정규식이 비었거나 올바르지 않거나 예문이 비면 아무것도 돌려주지 않는다', () => {
    expect(exampleMatches('  ', '또한, 이 결과는 중요하다.')).toEqual({ count: 0, texts: [] });
    expect(exampleMatches('또한(', '또한, 이 결과는 중요하다.')).toEqual({ count: 0, texts: [] });
    expect(exampleMatches('또한,', '   ')).toEqual({ count: 0, texts: [] });
  });

  it('서로 다른 글자가 걸리면 다섯 가지까지 보여 주고 횟수는 모두 센다', () => {
    const result = exampleMatches('[가-힣]+,', '가, 나, 다, 라, 마, 바,');
    expect(result.count).toBe(6);
    expect(result.texts).toEqual(['가,', '나,', '다,', '라,', '마,']);
  });
});
