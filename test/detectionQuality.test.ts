import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { AI_BLOG_PROSE, AI_FORMULA_PROSE, AI_HEDGE_PROSE, AI_PROSE, HUMAN_MAIL_PROSE, HUMAN_PROSE, HUMAN_REPORTED_PROSE } from './qualityCorpus';

const results = HUMAN_PROSE.map((text) => analyze(text));

describe('검사 정확도 표본', () => {
  it('사람이 쓴 산문 표본에는 패턴이 걸리지 않는다', () => {
    const patternIds = HUMAN_PROSE.flatMap((text) => analyze(text).spans.filter((span) => span.source === 'pattern').map((span) => span.ruleId));
    expect(patternIds).toEqual([]);
  });

  it('사람이 쓴 산문에는 걸린 곳이 없고 같은 종결어미 경고도 없다', () => {
    expect(results.flatMap((result) => result.spans)).toEqual([]);
    expect(results.flatMap((result) => result.warnings).filter((warning) => warning.id === 'M-SAME-ENDING' || warning.id === 'M-DUTY-ENDING')).toEqual([]);
  });

  it('같은 종결어미가 네 문장 이어질 때만 경고한다', () => {
    const repeated = analyze('그는 갑니다. 그는 봅니다. 그는 잡니다. 그는 먹습니다.');
    expect(repeated.warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
    const varied = analyze('그는 왔다. 그는 걸었다. 그는 않았다. 그는 잤다.');
    expect(varied.warnings.map((warning) => warning.id)).not.toContain('M-SAME-ENDING');
  });

  it('정중한 메일의 "습니다" 네 문장은 경고하지 않고 여섯 문장부터 경고한다', () => {
    const short = HUMAN_MAIL_PROSE.flatMap((text) => analyze(text, '메일').warnings);
    expect(short.filter((warning) => warning.id === 'M-SAME-ENDING')).toEqual([]);
    const long = analyze(
      '보고서를 보냅니다. 일정을 확인합니다. 예산을 검토합니다. 인력을 배정합니다. 회의를 잡습니다. 결과를 공유합니다.',
      '메일',
    );
    expect(long.warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
  });

  it('인사나 요청으로 끝나는 메일 모양 글은 장르를 고르지 않아도 같은 종결어미를 경고하지 않는다', () => {
    const mail = HUMAN_MAIL_PROSE.flatMap((text) => analyze(text).warnings);
    expect(mail.filter((warning) => warning.id === 'M-SAME-ENDING')).toEqual([]);
    const fourPolite = analyze('보고서를 보냅니다. 일정을 확인합니다. 예산을 검토합니다. 인력을 배정합니다.');
    expect(fourPolite.warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
  });

  it('확인해 주시기 바랍니다로 끝나는 메일 모양 글도 장르를 고르지 않아 같은 종결어미를 경고하지 않는다', () => {
    const requestClosings = [
      '견적서 보내 주셨습니다. 수량은 20개로 맞습니다. 납기는 12월 20일이면 됩니다. 확인해 주시기 바랍니다.',
      '자료를 첨부해 드렸습니다. 표지는 붉은색으로 맞습니다. 용량은 3메가입니다. 검토해 주시기 바랍니다.',
      '일정을 조율해 두었습니다. 장소는 5층 회의실입니다. 참석자는 네 명입니다. 회신해 주시면 감사하겠습니다.',
      '일정을 조율해 두었습니다. 장소는 5층 회의실입니다. 참석자는 네 명입니다. 보내 주시길 바랍니다.',
    ];
    for (const text of requestClosings) {
      expect(analyze(text).warnings.map((warning) => warning.id), text).not.toContain('M-SAME-ENDING');
    }
    const longMail = analyze('보고서를 보냅니다. 일정을 확인합니다. 예산을 검토합니다. 인력을 배정합니다. 회의를 잡습니다. 결과를 공유합니다. 확인해 주시기 바랍니다.');
    expect(longMail.warnings.map((warning) => warning.id)).toContain('M-SAME-ENDING');
  });

  it('AI가 쓴 글 열일곱 편 모두에서 걸린 곳을 찾는다', () => {
    expect(AI_PROSE.filter((text) => analyze(text, '논문').spans.length > 0)).toHaveLength(17);
  });

  it('AI가 쓴 글 열일곱 편 모두에서 걸린 곳이나 문서 경고를 찾는다', () => {
    const found = AI_PROSE.filter((text) => {
      const result = analyze(text);
      return result.spans.length > 0 || result.warnings.length > 0;
    });
    expect(found).toHaveLength(17);
  });

  it('인사말로 시작하거나 끝나는 AI 블로그 표본 여섯 편을 모두 짚는다', () => {
    const found = AI_BLOG_PROSE.filter((text) => {
      const result = analyze(text);
      return result.spans.length > 0 || result.warnings.length > 0;
    });
    expect(found).toHaveLength(6);
  });

  it('대구·빈 반론·범위 상승·결말 시간어·반복 표현·열거 형식을 모두 잡는다', () => {
    const ids = AI_PROSE.flatMap((text) => analyze(text, '논문').spans.filter((span) => span.source === 'pattern').map((span) => span.ruleId));
    expect(ids).toEqual(expect.arrayContaining(['C-8', 'D-11', 'D-12', 'A-21', 'D-2', 'A-20', 'F-5', 'G-1', 'C-1', 'C-9', 'D-3', 'A-10', 'A-22']));
  });
});

describe('인용과 목록 표시를 오해하지 않는다', () => {
  it('인용해 옮긴 남의 말에는 지적과 경고를 남기지 않는다', () => {
    const found = HUMAN_REPORTED_PROSE.flatMap((text) => {
      const result = analyze(text);
      return [...result.spans.map((span) => `${span.ruleId}:${span.text}`), ...result.warnings.map((warning) => warning.id)];
    });
    expect(found).toEqual([]);
  });

  it('사람을 가리키는 "첫째 아이"를 열거 접속사로 세지 않는다', () => {
    const people = analyze('첫째 아이는 수학을 좋아한다. 둘째 아이는 그림을 그린다. 셋째는 아직 어리다.');
    expect(people.warnings.map((warning) => warning.id)).not.toContain('M-OPENER');
    const enumeration = analyze('첫째는 비용이다. 둘째는 속도다. 셋째는 안정성이다.');
    expect(enumeration.warnings.map((warning) => warning.id)).toContain('M-OPENER');
  });
});

describe('짧은 AI 상투 문장 표본', () => {
  it('여섯 편을 모두 짚는다', () => {
    const found = AI_FORMULA_PROSE.filter((text) => {
      const result = analyze(text);
      return result.spans.length > 0 || result.warnings.length > 0;
    });
    expect(found).toHaveLength(6);
  });

  it('본 글 예고와 영향 전망 상투어를 각각 짚는다', () => {
    const ids = AI_FORMULA_PROSE.flatMap((text) => analyze(text).spans.map((span) => span.ruleId));
    expect(ids).toEqual(expect.arrayContaining(['D-14']));
    expect(analyze(AI_FORMULA_PROSE[0]).warnings.map((warning) => warning.id)).toContain('M-META-OPEN');
  });
});

describe('추측 종결과 범위 상승 확장 표본', () => {
  it('전망·기대 종결과 "단순히 ~을 넘어"를 쓴 AI 표본 두 편에서 걸린 곳을 찾는다', () => {
    const ids = AI_HEDGE_PROSE.flatMap((text) => analyze(text).spans.map((span) => span.ruleId));
    expect(ids).toEqual(expect.arrayContaining(['G-1', 'A-21']));
  });
});
