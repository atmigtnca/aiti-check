import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { recordAnalysis } from '../src/history/recordAnalysis';

const TEXT = '이 문제에 있어 중요하다. 결론적으로 설계에 있어서 핵심이다. 운영에 있어 필요하다.';

describe('저장된 기록의 지금 규칙 분석', () => {
  it('저장 당시 걸린 곳 수와 지금 규칙의 수가 같으면 일치로 본다', () => {
    const expected = analyze(TEXT, '일반');
    const reanalysis = recordAnalysis({ text: TEXT, genre: '일반', hitCount: expected.spans.length });
    expect(reanalysis.matchesStored).toBe(true);
    expect(reanalysis.currentHitCount).toBe(expected.spans.length);
    expect(reanalysis.result.spans.length).toBe(expected.spans.length);
  });

  it('수와 다르면 불일치로 알려 화면이 규칙 변경을 설명하게 한다', () => {
    const expected = analyze(TEXT, '일반');
    const reanalysis = recordAnalysis({ text: TEXT, genre: '일반', hitCount: expected.spans.length + 1 });
    expect(reanalysis.matchesStored).toBe(false);
    expect(reanalysis.currentHitCount).toBe(expected.spans.length);
  });

  it('장르에 따라 걸린 곳 수가 달라질 수 있음을 그대로 반영한다', () => {
    const text = '이 결과는 매우 중요하다. 또한, 우리는 이를 통해 알 수 있다.';
    const general = recordAnalysis({ text, genre: '일반', hitCount: 0 });
    const report = recordAnalysis({ text, genre: '보고서', hitCount: 0 });
    expect(general.result.genre).toBe('일반');
    expect(report.result.genre).toBe('보고서');
  });
});
