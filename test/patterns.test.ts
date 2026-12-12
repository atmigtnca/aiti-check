import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const ids = (text: string, genre: Parameters<typeof analyze>[1] = '일반') =>
  analyze(text, genre).spans.filter((s) => s.source === 'pattern').map((s) => s.ruleId);

const cases: { id: string; hit: string; miss: string }[] = [
  { id: 'A-2', hit: '교육을 통해 배우고 실습을 통해 익히며 평가를 통해 확인한다.', miss: '교육을 통해 배우고 실습으로 익힌다.' },
  { id: 'A-3', hit: '이 문제에 있어 중요하다. 설계에 있어서 핵심이다. 운영에 있어 필요하다.', miss: '이 문제에서 중요한 점을 본다.' },
  { id: 'A-8', hit: '그 결과는 타당하다고 판단되어진다.', miss: '그 결과는 타당하다고 판단된다.' },
  { id: 'A-9', hit: 'AI에 의해 생성된 이미지가 늘었다.', miss: 'AI가 만든 이미지가 늘었다.' },
  { id: 'A-19', hit: '학교에서의 생활은 즐겁다.', miss: '학교 생활은 즐겁다.' },
  { id: 'C-11', hit: '비용이 낮아지면서, 경쟁이 늘었고, 품질은 오르지만, 가격은 내렸다.', miss: '비용이 낮아지면서 경쟁이 늘었다.' },
  { id: 'D-1', hit: '결론적으로 이 방법이 낫다.', miss: '이 방법이 낫다.' },
  { id: 'D-2', hit: '이 결과는 시사하는 바가 크다.', miss: '이 결과로 비용이 줄었다.' },
  { id: 'D-8', hit: '필요한 것은 방향이다.', miss: '방향이 필요하다.' },
  { id: 'H-4', hit: '즉 비용이다. 즉 시간이다. 즉 사람이다.', miss: '즉 비용이 문제다.' },
  { id: 'I-3', hit: '크다는 것이다. 작다는 뜻이다. 같다는 점이다.', miss: '변화가 크다는 것이다.' },
  { id: 'J-1', hit: '**비용**과 **시간**, **사람**이 중요하다.', miss: '**비용**이 중요하다.' },
  { id: 'A-21', hit: '단순한 비용 절감을 넘어 조직 문화를 바꿨다.', miss: '비용을 절감했다.' },
  { id: 'C-8', hit: '기술이 아니라 사람이다. 도구가 아니라 태도이다.', miss: '기술이 아니라 사람이다.' },
  { id: 'D-11', hit: '첫 번째 문장은 충분히 길게 적는다. 두 번째 문장도 충분히 길게 적는다. 세 번째 문장도 충분히 길게 적는다. 네 번째 문장도 충분히 길게 적는다. 향후 시장이 커질 것이다.', miss: '향후 시장이 커진다. 두 번째 문장도 충분히 길게 적는다. 세 번째 문장도 충분히 길게 적는다. 네 번째 문장도 충분히 길게 적는다.' },
  { id: 'D-12', hit: '성과는 컸다. 물론 과제도 남아 있다.', miss: '안전 기준 정비도 과제로 남아 있다.' },
  { id: 'A-20', hit: '서비스는 확산되고 있다. 규제도 강화되고 있다. 구조가 재편되고 있다.', miss: '서비스는 확산되고 있다. 규제는 강화됐다.' },
  { id: 'F-5', hit: '구조적 변화가 크다. 기술적 안정성도 높다. 전략적 함의가 있다.', miss: '구조적 변화가 크다. 기술은 안정적이다.' },
  { id: 'G-1', hit: '시장은 커질 것으로 보인다. 반응도 좋을 것으로 예상된다.', miss: '시장은 커질 것으로 보인다.' },
  { id: 'C-1', hit: '첫째, 비용이 낮다. 둘째, 속도가 빠르다. 셋째, 안정적이다. 넷째, 확장이 쉽다.', miss: '첫째, 비용이 낮다. 둘째, 속도가 빠르다. 셋째, 안정적이다.' },
  { id: 'C-9', hit: '1) 비용이 낮다. 2) 속도가 빠르다. 3) 안정적이다.', miss: '1) 비용이 낮다. 2) 속도가 빠르다.' },
  { id: 'D-3', hit: '이번 변화는 크게 세 가지로 나눌 수 있다. 비용, 속도, 안정성이다.', miss: '비용, 속도, 안정성을 본다.' },
  { id: 'A-10', hit: '비용을 줄일 수 있다. 속도를 높일 수 있다. 정확도를 개선할 수 있다. 확장도 할 수 있다.', miss: '비용을 줄일 수 있다. 속도는 충분하다. 정확도도 높다.' },
  { id: 'A-22', hit: '이 정책이 효과적이라는 점은 분명하다.', miss: '한계도 분명하다. 그는 분명히 말했다. 입장을 명확히 했다.' },
];

describe('패턴 탐지기', () => {
  it('12종 이상을 다룬다', () => {
    expect(new Set(cases.map((c) => c.id)).size).toBeGreaterThanOrEqual(12);
  });

  it.each(cases)('$id: 걸리는 글은 걸리고 안 걸리는 글은 안 걸린다', ({ id, hit, miss }) => {
    expect(ids(hit)).toContain(id);
    expect(ids(miss)).not.toContain(id);
  });

  it('C-11은 3~5회 S2, 6회 이상 S1이다', () => {
    const three = analyze('하고, 먹으며, 자지만, 끝.').spans.filter((s) => s.ruleId === 'C-11');
    expect(three.every((s) => s.severity === 'S2')).toBe(true);
    const six = analyze('하고, 먹으며, 자지만, 놀고, 쉬며, 일하지만, 끝.').spans.filter((s) => s.ruleId === 'C-11');
    expect(six).toHaveLength(6);
    expect(six.every((s) => s.severity === 'S1')).toBe(true);
  });

  it('A-2는 문서 전체가 아니라 한 문단 안 횟수를 센다', () => {
    expect(ids('교육을 통해 배운다.\n\n실습을 통해 익힌다.\n\n평가를 통해 확인한다.')).not.toContain('A-2');
  });
});
