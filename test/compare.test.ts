import { describe, expect, it } from 'vitest';
import { changeRate, detectMeaningLoss, editDistance, measureChangeRate } from '../src/compare/compare';
import { compare, newRestoreTells } from '../src/compare/engineCompare';

describe('전후 비교', () => {
  it('줄어든 항목과 점수 변화를 보여 주고, 의미 변경이 없으면 개선으로 친다', () => {
    const c = compare('결론적으로 이 방법이 2배 낫다.', '이 방법이 2배 낫다.');
    expect(c.reduced.map((d) => d.ruleId)).toContain('D-1');
    expect(c.scoreDelta).toBeLessThan(0);
    expect(c.improved).toBe(true);
  });

  it('문서 경고만 줄면 점수가 같아도 개선으로 친다', () => {
    const pairs: [string, string][] = [
      [
        '이 태도는 중요하다. 이 습관은 결과를 바꾼다. 이 방식은 삶을 만들다.',
        '이 태도는 일을 대하는 마음가짐을 가리킨다. 아침마다 순서를 정해 두면 챙길 일이 줄어든다. 이 방식은 집에서도 써먹을 수 있다.',
      ],
      [
        '노력은 중요하다. 습관은 결과를 바꾼다. 태도는 삶을 만들다.',
        '노력은 매일 조금씩 쌓는 쪽에 가깝다. 같은 일을 또박또박 해내면 실수가 줄어든다. 태도는 얼굴에 먼저 드러난다.',
      ],
    ];
    for (const [before, after] of pairs) {
      const c = compare(before, after, '일반');
      expect(c.scoreDelta, before).toBe(0);
      expect(c.after.warnings.length, before).toBeLessThan(c.before.warnings.length);
      expect(c.after.spans.length, before).toBeLessThanOrEqual(c.before.spans.length);
      expect(c.meaningChanges, before).toEqual([]);
      expect(c.improved, before).toBe(true);
    }
    const same = '이 태도는 중요하다. 이 습관은 결과를 바꾼다. 이 방식은 삶을 만들다.';
    expect(compare(same, same, '일반').improved).toBe(false);
  });

  it('숫자가 바뀌면 의미 변경 의심이고 개선으로 치지 않는다', () => {
    const c = compare('결론적으로 매출이 30% 늘었다.', '매출이 40% 늘었다.');
    expect(c.meaningChanges).toEqual([
      { kind: '숫자', original: '30', sentence: { index: 1, before: '결론적으로 매출이 30% 늘었다.', after: '매출이 40% 늘었다.' } },
    ]);
    expect(c.scoreDelta).toBeLessThan(0);
    expect(c.improved).toBe(false);
  });

  it('천 단위 쉼표만 다른 같은 수는 의미 변경으로 짚지 않는다', () => {
    expect(detectMeaningLoss('참가자는 3,000명이었습니다.', '참가자는 3000명이었습니다.')).toEqual([]);
    expect(detectMeaningLoss('참가자는 3000명이었습니다.', '참가자는 3,000명이었습니다.')).toEqual([]);
    expect(detectMeaningLoss('예산은 1,250,000원이었습니다.', '예산은 1250000원이었습니다.')).toEqual([]);
    expect(detectMeaningLoss('비율은 3,000.5였습니다.', '비율은 3000.5였습니다.')).toEqual([]);
    expect(compare('결론적으로 참가자는 3,000명이었습니다.', '참가자는 3000명이었습니다.').improved).toBe(true);
  });

  it('천 단위 쉼표가 있어도 값이 다르면 의미 변경이다', () => {
    expect(detectMeaningLoss('참가자는 3,000명이었습니다.', '참가자는 4,000명이었습니다.')).toMatchObject([{ kind: '숫자', original: '3,000' }]);
    expect(detectMeaningLoss('참가자는 3,000명이었습니다.', '참가자는 300명이었습니다.')).toMatchObject([{ kind: '숫자', original: '3,000' }]);
  });

  it('말투가 존댓말과 반말 사이에서 바뀌면 의미 변경 의심이다', () => {
    expect(detectMeaningLoss('비용이 낮습니다. 속도도 빠릅니다.', '비용이 낮다. 속도도 빠르다.')).toContainEqual({
      kind: '말투',
      original: '존댓말 → 반말',
    });
    expect(detectMeaningLoss('비용이 낮습니다. 속도도 빠릅니다.', '비용이 낮습니다. 속도는 충분합니다.')).toEqual([]);
    expect(detectMeaningLoss('비용은 낮다. 속도는 빠릅니다.', '비용은 낮습니다. 속도는 빠릅니다.')).toEqual([]);
    expect(detectMeaningLoss('검토가 필요합니다.', '검토가 필요하다.')).toContainEqual({
      kind: '말투',
      original: '존댓말 → 반말',
    });
    expect(detectMeaningLoss('검토가 필요하다.', '검토가 필요합니다.')).toContainEqual({
      kind: '말투',
      original: '반말 → 존댓말',
    });
    expect(detectMeaningLoss('검토가 필요합니다.', '검토가 필요합니다.')).toEqual([]);
    expect(detectMeaningLoss('검토 결과입니다. 첨부 파일을 확인하세요.', '검토 결과입니다. 첨부 파일을 확인하세요.')).toEqual([]);
    const c = compare('결론적으로 비용이 낮습니다. 속도도 빠릅니다.', '비용이 낮다. 속도도 빠르다.');
    expect(c.scoreDelta).toBeLessThan(0);
    expect(c.improved).toBe(false);
  });

  it('따옴표 안 문장이 바뀌거나 사라지면 의미 변경 의심이다', () => {
    expect(detectMeaningLoss('그는 "내일 간다"고 했다.', '그는 "모레 간다"고 했다.')).toEqual([{ kind: '인용', original: '내일 간다' }]);
    expect(detectMeaningLoss('그는 “내일 간다”고 했다.', '그는 간다고 했다.')).toHaveLength(1);
    expect(detectMeaningLoss('그는 "내일 간다"고 했다.', '그가 "내일 간다"고 말했다.')).toEqual([]);
  });

  it('변경률은 글자 단위 편집 거리 비율이고 30% 초과 경고, 50% 초과 과윤문', () => {
    expect(editDistance('가나다', '가다')).toBe(1);
    expect(changeRate('가나다라마바사아자차', '가나다라마바사아자차')).toBe(0);
    expect(compare('가나다라마바사아자차', '가나다라마바사아XY').changeLevel).toBe('정상');
    expect(compare('가나다라마바사아자차', '가나다라마바XYZW').changeLevel).toBe('경고');
    expect(compare('가나다라마바사아자차', '가나다라마XYZWV').changeLevel).toBe('경고');
    expect(compare('가나다라마바사아자차', '가나다라XYZWVU').changeLevel).toBe('과윤문');
  });

  it('앞뒤가 같은 긴 글은 그 구간을 잘라 정확한 변경률을 낸다', () => {
    const head = '가'.repeat(5_000);
    const tail = '나'.repeat(5_000);
    const info = measureChangeRate(`${head}X${tail}`, `${head}Y${tail}`);
    expect(info.estimated).toBe(false);
    expect(info.rate).toBeLessThan(0.01);
  });

  it('완전히 다른 20,000자 두 글은 선형 시간 추정으로 과윤문을 알린다', () => {
    const before = '가'.repeat(20_000);
    const after = '나'.repeat(20_000);
    const info = measureChangeRate(before, after);
    expect(info.estimated).toBe(true);
    expect(info.rate).toBe(1);
    const c = compare(before, after);
    expect(c.changeRateEstimated).toBe(true);
    expect(c.changeLevel).toBe('과윤문');
  });

  it('짧은 글은 추정 없이 정확한 편집 거리를 쓴다', () => {
    const info = measureChangeRate('가나다라마바사아자차', '가나다라마바XY');
    expect(info.estimated).toBe(false);
    expect(info.rate).toBe(changeRate('가나다라마바사아자차', '가나다라마바XY'));
    expect(compare('결론적으로 좋다.', '좋다.').changeRateEstimated).toBe(false);
  });

  it('원문에 없던 restore 표현이 생기면 새로 생긴 AI 티로 표시한다', () => {
    const before = '이 교육은 직원이 잠재력을 발휘하도록 돕는다.';
    const after = '이 교육은 직원의 잠재력을 잠금 해제한다.';
    expect(newRestoreTells(before, after).map((t) => t.ruleId)).toContain('AST-01');
    expect(compare(before, after).newRestoreTells.length).toBeGreaterThan(0);
    expect(newRestoreTells(after, after)).toEqual([]);
  });

  it('전후의 문서 경고 변화만 값과 함께 모은다', () => {
    const before = '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.';
    const after = '그는 갔다. 그녀는 보았다. 아이는 잤다. 우리는 먹었다.';
    const c = compare(before, after);
    expect(c.warningDeltas).toContainEqual({ id: 'M-SAME-ENDING', name: '같은 종결어미 연속', before: 4, after: 0 });
    expect(c.warningDeltas.every((delta) => delta.before !== delta.after)).toBe(true);
    expect(compare(after, before).warningDeltas).toContainEqual({ id: 'M-SAME-ENDING', name: '같은 종결어미 연속', before: 0, after: 4 });
  });

  it('문서 경고가 그대로면 변화 목록에 넣지 않는다', () => {
    const same = '그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.';
    expect(compare(same, same).warningDeltas).toEqual([]);
  });

  it('의미 변경이 난 문장을 원문과 고친 글에서 같은 자리로 짝짓는다', () => {
    const c = compare('첫 문장이다. 매출이 30% 늘었다. 마지막 문장이다.', '첫 문장이다. 매출이 40% 늘었다. 마지막 문장이다.');
    expect(c.meaningChanges).toEqual([
      { kind: '숫자', original: '30', sentence: { index: 2, before: '매출이 30% 늘었다.', after: '매출이 40% 늘었다.' } },
    ]);
  });

  it('고친 글에 같은 자리 문장이 없으면 짝을 비운다', () => {
    const c = compare('첫 문장이다. 매출이 30% 늘었다.', '첫 문장이다.');
    expect(c.meaningChanges[0].sentence).toEqual({ index: 2, before: '매출이 30% 늘었다.', after: null });
  });

  it('고친 글 앞에 문장이 끼어들어도 숫자 변경을 제 문장과 짝짓는다', () => {
    const c = compare('첫 문장이다. 매출이 30% 늘었다.', '새 문장이다. 첫 문장이다. 매출이 40% 늘었다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '숫자',
        original: '30',
        sentence: { index: 2, before: '매출이 30% 늘었다.', after: '매출이 40% 늘었다.' },
      },
    ]);
  });

  it('고친 글 앞에 문장이 끼어들어도 인용 변경을 제 문장과 짝짓는다', () => {
    const c = compare('첫 문장이다. 그는 "내일 간다"고 했다.', '새 문장이다. 첫 문장이다. 그는 "모레 간다"고 했다.');
    expect(c.meaningChanges[0]).toMatchObject({
      kind: '인용',
      original: '내일 간다',
      sentence: { index: 2, before: '그는 "내일 간다"고 했다.', after: '그는 "모레 간다"고 했다.' },
    });
  });

  it('인용 변경은 그 문장을 찾고 말투 변경은 문장 짝이 없다', () => {
    const quote = compare('그는 "내일 간다"고 했다. 끝이다.', '그는 "모레 간다"고 했다. 끝이다.');
    expect(quote.meaningChanges[0]).toMatchObject({
      kind: '인용',
      original: '내일 간다',
      sentence: { index: 1, before: '그는 "내일 간다"고 했다.', after: '그는 "모레 간다"고 했다.' },
    });
    const speech = compare('비용이 낮습니다. 속도도 빠릅니다.', '비용이 낮다. 속도도 빠르다.');
    expect(speech.meaningChanges.find((change) => change.kind === '말투')?.sentence).toBeUndefined();
  });
});

describe('숫자·인용 문장 짝은 닮은 문장에만 붙인다', () => {
  const unrelatedPairs = [
    { before: '첫 문장이다. 매출이 30% 늘었다.', after: '완전히 다른 글이다. 다른 얘기만 한다.' },
    { before: '이 글은 초안이다. 참가자는 3,000명이었다.', after: '구성을 바꿨다. 날씨가 좋았다.' },
    { before: '요약이다. 예산은 40억이었다. 끝이다.', after: '다른 글이다. 사람들이 모였다. 끝이다.' },
    { before: '서론이다. 그는 "내일 간다"고 했다.', after: '서론을 고쳤다. 모두 웃었다.' },
  ];

  it('내용이 다른 문장을 숫자·인용 변경의 고친 문장으로 보여 주지 않는다', () => {
    for (const pair of unrelatedPairs) {
      const changes = compare(pair.before, pair.after).meaningChanges;
      expect(changes.length).toBeGreaterThan(0);
      expect(changes.map((change) => change.sentence?.after ?? null)).toEqual(changes.map(() => null));
    }
  });

  it('긴 글에서 문장이 멀리 옮겨져도 숫자 변경의 짝을 찾는다', () => {
    const filler = Array.from({ length: 60 }, (_, i) => `안건 ${i + 1}번 자료를 검토했다.`);
    const head = '매출은 30% 늘었다.';
    const tail = '매출은 40% 늘었다.';
    const changes = compare([head, ...filler].join(' '), [...filler, tail].join(' ')).meaningChanges;
    expect(changes).toContainEqual({
      kind: '숫자',
      original: '30',
      sentence: { index: 1, before: head, after: tail },
    });
    expect(changes.filter((change) => change.kind === '부정')).toEqual([]);
  });

  it('숫자만 바뀐 짧은 문장도 제 짝을 그대로 보여 준다', () => {
    const c = compare('값은 3개다.', '값은 5개다.');
    expect(c.meaningChanges).toEqual([
      { kind: '숫자', original: '3', sentence: { index: 1, before: '값은 3개다.', after: '값은 5개다.' } },
    ]);
  });

  it('문장 일부를 고쳐도 숫자 자리가 남으면 짝을 보여 준다', () => {
    const c = compare('결론적으로 매출이 30% 늘었다.', '매출이 40% 늘었다.');
    expect(c.meaningChanges[0].sentence).toEqual({
      index: 1,
      before: '결론적으로 매출이 30% 늘었다.',
      after: '매출이 40% 늘었다.',
    });
  });
});

describe('본문 밖 숫자는 의미 변경으로 세지 않는다', () => {
  it('인용 안 숫자가 바뀌면 인용 한 건으로만 짚는다', () => {
    const changes = detectMeaningLoss('보고서는 "3일 만에 끝났다"고 했다.', '보고서는 "5일 만에 끝났다"고 했다.');
    expect(changes).toEqual([{ kind: '인용', original: '3일 만에 끝났다' }]);
  });

  it('인용 밖 본문의 같은 숫자가 바뀌면 그대로 짚는다', () => {
    const changes = detectMeaningLoss('그는 "3일"이라고 했다. 실제로는 3일 걸렸다.', '그는 "3일"이라고 했다. 실제로는 5일 걸렸다.');
    expect(changes).toEqual([{ kind: '숫자', original: '3' }]);
  });

  it('코드 안 숫자와 링크 주소 숫자는 숫자 변경이 아니다', () => {
    expect(detectMeaningLoss('버전은 `3.2`다.', '버전은 `3.4`다.')).toEqual([]);
    expect(detectMeaningLoss('자료는 [문서](https://example.com/3)에 있다.', '자료는 [문서](https://example.com/4)에 있다.')).toEqual([]);
  });

  it('본문 숫자가 바뀌면 인용이 있어도 짚는다', () => {
    const c = compare('그는 "내일 간다"고 했다. 매출은 30% 늘었다.', '그는 "내일 간다"고 했다. 매출은 40% 늘었다.');
    expect(c.meaningChanges).toEqual([
      { kind: '숫자', original: '30', sentence: { index: 2, before: '매출은 30% 늘었다.', after: '매출은 40% 늘었다.' } },
    ]);
  });
});

describe('숫자는 제 문장 안에서 맞댄다', () => {
  it('두 문장의 값이 함께 밀린 경우 변경 두 건을 센다', () => {
    const changes = detectMeaningLoss('매출은 20% 늘었다. 비용은 30% 줄었다.', '매출은 30% 늘었다. 비용은 40% 줄었다.');
    expect(changes).toEqual([
      { kind: '숫자', original: '20' },
      { kind: '숫자', original: '30' },
    ]);
  });

  it('한 문장을 둘로 나눠도 숫자는 변경이 아니다', () => {
    expect(detectMeaningLoss('매출은 20%이고 비용은 30%다.', '매출은 20%다. 비용은 30%다.')).toEqual([]);
  });

  it('두 문장을 하나로 합쳐도 숫자는 변경이 아니다', () => {
    expect(detectMeaningLoss('매출은 20%다. 비용은 30%다.', '매출은 20%이고 비용은 30%다.')).toEqual([]);
  });

  it('문장 순서를 바꿔도 숫자는 변경이 아니다', () => {
    expect(detectMeaningLoss('매출은 20% 늘었다. 비용은 30% 줄었다.', '비용은 30% 줄었다. 매출은 20% 늘었다.')).toEqual([]);
  });

  it('두 문장의 값이 서로 뒤바뀌면 두 건을 짚는다', () => {
    const changes = detectMeaningLoss('매출은 20% 늘었다. 비용은 30% 줄었다.', '매출은 30% 늘었다. 비용은 20% 줄었다.');
    expect(changes.map((change) => change.original)).toEqual(['20', '30']);
  });
});

describe('인용은 나온 횟수만큼 맞댄다', () => {
  it('같은 인용이 두 문장에 있고 한 곳만 바뀌면 그 문장을 짚는다', () => {
    const c = compare('그는 "간다"고 했다. 그녀도 "간다"고 했다.', '그는 "간다"고 했다. 그녀도 "먹는다"고 했다.');
    expect(c.meaningChanges).toEqual([
      { kind: '인용', original: '간다', sentence: { index: 2, before: '그녀도 "간다"고 했다.', after: '그녀도 "먹는다"고 했다.' } },
    ]);
  });

  it('같은 인용이 두 번 남아 있으면 짚지 않는다', () => {
    expect(detectMeaningLoss('그는 "간다"고 했다. 그녀도 "간다"고 했다.', '그는 "간다"고 했다. 그녀도 "간다"고 했다.')).toEqual([]);
  });

  it('한 문장 안에서 같은 인용을 두 번 썼는데 한 번만 남으면 짚는다', () => {
    expect(detectMeaningLoss('그는 "간다"고 말하고 "간다"고 썼다.', '그는 "간다"고 말하고 "먹는다"고 썼다.')).toEqual([
      { kind: '인용', original: '간다' },
    ]);
  });

  it('인용이 다른 문장으로 옮겨 가기만 하면 짚지 않는다', () => {
    expect(detectMeaningLoss('그는 "내일 온다"고 했다. 오늘은 비가 온다.', '오늘은 비가 온다. 그는 "내일 온다"고 했다.')).toEqual([]);
  });

  it('앞 문장의 인용만 바뀌면 앞 문장을 짚는다', () => {
    const c = compare('그는 "간다"고 했다. 그녀도 "간다"고 했다.', '그는 "먹는다"고 했다. 그녀도 "간다"고 했다.');
    expect(c.meaningChanges[0].sentence?.index).toBe(1);
  });
});

describe('새로 생긴 숫자와 인용도 의미 변경으로 짚는다', () => {
  it('고친 글에 숫자가 새로 생기면 그 숫자를 짚는다', () => {
    expect(detectMeaningLoss('학생이 모였다. 회의가 오래 걸렸다.', '학생이 12명 모였다. 회의가 오래 걸렸다.')).toEqual([
      { kind: '숫자', original: '12' },
    ]);
  });

  it('새로 생긴 숫자는 원래 문장과 짝지어 보여 준다', () => {
    const c = compare('학생이 모였다. 회의가 오래 걸렸다.', '학생이 12명 모였다. 회의가 오래 걸렸다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '숫자',
        original: '12',
        sentence: { index: 1, before: '학생이 모였다.', after: '학생이 12명 모였다.' },
      },
    ]);
    expect(c.improved).toBe(false);
  });

  it('숫자가 바뀌고 새 숫자까지 생기면 새 숫자만 더해 짚는다', () => {
    const changes = detectMeaningLoss('매출은 20% 늘었다.', '매출은 30% 늘었고 직원은 50명이었다.');
    expect(changes).toEqual([
      { kind: '숫자', original: '20' },
      { kind: '숫자', original: '50' },
    ]);
  });

  it('같은 숫자가 다른 문장으로 옮겨 가기만 하면 새로 생긴 것으로 짚지 않는다', () => {
    expect(detectMeaningLoss('매출은 20% 늘었다. 비용은 줄었다.', '비용은 줄었다. 매출은 20% 늘었다.')).toEqual([]);
  });

  it('숫자를 글자로 풀어 쓴 같은 값은 새로 생긴 것으로 짚지 않는다', () => {
    expect(detectMeaningLoss('학생이 12명 모였다.', '학생이 열두 명 모였다.')).toEqual([]);
  });

  it('고친 글에 인용이 새로 생기면 그 인용을 짚는다', () => {
    expect(detectMeaningLoss('그는 조용히 말했다. 모두 들었다.', '그는 "빨리 가자"고 말했다. 모두 들었다.')).toEqual([
      { kind: '인용', original: '빨리 가자' },
    ]);
  });

  it('새로 생긴 인용은 원래 문장과 짝지어 보여 준다', () => {
    const c = compare('그는 조용히 말했다. 모두 들었다.', '그는 "빨리 가자"고 말했다. 모두 들었다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '인용',
        original: '빨리 가자',
        sentence: { index: 1, before: '그는 조용히 말했다.', after: '그는 "빨리 가자"고 말했다.' },
      },
    ]);
  });
});

describe('시간 단어는 짝 문장에서 맞댄다', () => {
  it('요일이 바뀌면 원래 요일을 짚는다', () => {
    const c = compare('회의는 월요일에 열린다. 자료는 준비됐다.', '회의는 화요일에 열린다. 자료는 준비됐다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '시간',
        original: '월요일',
        sentence: { index: 1, before: '회의는 월요일에 열린다.', after: '회의는 화요일에 열린다.' },
      },
    ]);
    expect(c.improved).toBe(false);
  });

  it('오전과 오후가 바뀌면 같은 숫자여도 짚는다', () => {
    expect(detectMeaningLoss('회의는 오전 9시에 시작한다. 자료는 준비됐다.', '회의는 오후 9시에 시작한다. 자료는 준비됐다.')).toEqual([
      { kind: '시간', original: '오전' },
    ]);
  });

  it('어제가 내일로 바뀌면 짚는다', () => {
    expect(detectMeaningLoss('보고서는 어제 냈다. 오늘도 바쁘다.', '보고서는 내일 낼 예정이다. 오늘도 바쁘다.')).toContainEqual({
      kind: '시간',
      original: '어제',
    });
  });

  it('같은 요일이 다른 문장으로 옮겨 가기만 하면 짚지 않는다', () => {
    expect(detectMeaningLoss('회의는 월요일에 열린다. 자료는 준비됐다.', '자료는 준비됐다. 회의는 월요일에 열린다.')).toEqual([]);
  });

  it('인용 안 요일이 바뀌면 시간으로 두 번 짚지 않고 인용으로만 짚는다', () => {
    expect(detectMeaningLoss('그는 "월요일에 온다"고 했다.', '그는 "화요일에 온다"고 했다.')).toEqual([
      { kind: '인용', original: '월요일에 온다' },
    ]);
  });

  it('짝 문장에 요일이 새로 생기면 그 요일을 짚는다', () => {
    const changes = detectMeaningLoss('회의는 다음 주에 열린다. 자료는 준비됐다.', '회의는 다음 주 월요일에 열린다. 자료는 준비됐다.');
    expect(changes).toEqual([{ kind: '시간', original: '월요일' }]);
  });

  it('한 문장에 요일이 둘 있는데 하나만 바뀌면 그 요일만 짚는다', () => {
    const changes = detectMeaningLoss(
      '그는 월요일에 보고하고 금요일에 마감했다.',
      '그는 화요일에 보고하고 금요일에 마감했다.',
    );
    expect(changes).toEqual([{ kind: '시간', original: '월요일' }]);
  });
});

describe('방향과 계절 단어는 짝 문장에서 맞댄다', () => {
  it('동쪽이 서쪽으로 바뀌면 방향 변경으로 짚는다', () => {
    const c = compare('결론적으로 회의장은 동쪽에 있다.', '회의장은 서쪽에 있다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '방향',
        original: '동쪽',
        sentence: { index: 1, before: '결론적으로 회의장은 동쪽에 있다.', after: '회의장은 서쪽에 있다.' },
      },
    ]);
    expect(c.improved).toBe(false);
  });

  it('봄이 가을로 바뀌면 계절 변경으로 짚는다', () => {
    const c = compare('행사는 봄에 열린다. 준비는 끝났다.', '행사는 가을에 열린다. 준비는 끝났다.');
    expect(c.meaningChanges).toContainEqual({
      kind: '계절',
      original: '봄',
      sentence: { index: 1, before: '행사는 봄에 열린다.', after: '행사는 가을에 열린다.' },
    });
  });

  it('왼쪽이 오른쪽으로 바뀌면 방향 변경으로 짚는다', () => {
    expect(detectMeaningLoss('표는 왼쪽에 붙였다. 메모는 남았다.', '표는 오른쪽에 붙였다. 메모는 남았다.')).toContainEqual({
      kind: '방향',
      original: '왼쪽',
    });
  });

  it('조사만 붙은 방향이 바뀌면 방향 변경으로 짚는다', () => {
    expect(detectMeaningLoss('버스는 남으로 갔다. 날은 맑았다.', '버스는 북으로 갔다. 날은 맑았다.')).toContainEqual({
      kind: '방향',
      original: '남',
    });
  });

  it('같은 방향이 다른 문장으로 옮겨 가기만 하면 짚지 않는다', () => {
    expect(detectMeaningLoss('회의장은 동쪽에 있다. 자료는 준비됐다.', '자료는 준비됐다. 회의장은 동쪽에 있다.')).toEqual([]);
  });

  it('인용 안 계절이 바뀌면 계절로 두 번 짚지 않고 인용으로만 짚는다', () => {
    expect(detectMeaningLoss('그는 "봄에 온다"고 했다.', '그는 "가을에 온다"고 했다.')).toEqual([
      { kind: '인용', original: '봄에 온다' },
    ]);
  });

  it('짝 문장에 방향이 새로 생기면 그 방향을 짚는다', () => {
    expect(detectMeaningLoss('회의는 실내에서 열린다. 자료는 준비됐다.', '회의는 동쪽 홀에서 열린다. 자료는 준비됐다.')).toEqual([
      { kind: '방향', original: '동쪽' },
    ]);
  });
});

describe('숫자 단위는 짝 문장에서 맞댄다', () => {
  it('같은 값인데 단위가 명에서 곳으로 바뀌면 짚는다', () => {
    const c = compare('참가자는 30명이었다. 자료는 준비됐다.', '참가자는 30곳이었다. 자료는 준비됐다.');
    expect(c.meaningChanges).toEqual([
      {
        kind: '숫자',
        original: '30명',
        sentence: { index: 1, before: '참가자는 30명이었다.', after: '참가자는 30곳이었다.' },
      },
    ]);
    expect(c.improved).toBe(false);
  });

  it('퍼센트가 원으로 바뀌면 짚는다', () => {
    expect(detectMeaningLoss('매출은 30% 늘었다. 비용은 줄었다.', '매출은 30원 늘었다. 비용은 줄었다.')).toContainEqual({
      kind: '숫자',
      original: '30%',
    });
  });

  it('글자로 풀어 쓴 같은 값과 같은 단위는 짚지 않는다', () => {
    expect(detectMeaningLoss('학생이 열두 명 모였다. 회의가 길었다.', '학생이 12명 모였다. 회의가 길었다.')).toEqual([]);
  });

  it('짝 문장에서 단위만 사라지면 짚지 않는다', () => {
    expect(detectMeaningLoss('매출은 30% 늘었다. 비용은 줄었다.', '매출은 30 늘었다. 비용은 줄었다.')).toEqual([]);
  });

  it('인용 안 단위가 바뀌면 단위로 두 번 짚지 않고 인용으로만 짚는다', () => {
    expect(detectMeaningLoss('그는 "30명이 온다"고 했다.', '그는 "30곳이 온다"고 했다.')).toEqual([
      { kind: '인용', original: '30명이 온다' },
    ]);
  });
});
