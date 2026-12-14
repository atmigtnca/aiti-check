import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { HUMAN_MAIL_PROSE } from './mailFormulaCorpus';

const mailWarnings = (text: string, genre: '일반' | '보고서' | '논문' | '메일' = '메일') =>
  analyze(text, genre).warnings.filter((warning) => warning.id === 'M-MAIL-FORMULA');

const GREETING_MAIL =
  '새해 복 많이 받으십시오. 댁내 평안하시길 바랍니다. 무더운 날씨에도 건강 유의하시기 바랍니다. 앞으로도 잘 부탁드립니다.';
const HOLIDAY_MAIL = '설날 잘 보내십시오. 추석 연휴 잘 보내세요. 새해 복 많이 받으세요. 복 많이 받으십시오.';

describe('메일 계절·안부 인사 형식 문장', () => {
  it('새해 복·댁내 평안·날씨 건강 당부만 있는 메일을 경고한다', () => {
    expect(mailWarnings(GREETING_MAIL)).toMatchObject([{ id: 'M-MAIL-FORMULA', value: 3 }]);
  });

  it('명절 인사만 있는 메일을 경고한다', () => {
    expect(mailWarnings(HOLIDAY_MAIL)).toMatchObject([{ id: 'M-MAIL-FORMULA', value: 4 }]);
  });

  it('일정과 자료를 담은 사람 메일은 인사말이 겹쳐도 경고하지 않는다', () => {
    const text = '안녕하세요. 새해 복 많이 받으십시오. 댁내 평안하시길 바랍니다. 1월 5일 오후 3시 회의 자료를 첨부합니다. 확인 부탁드립니다.';
    expect(mailWarnings(text)).toEqual([]);
  });

  it('사람 메일 표본 여덟 편은 경고하지 않는다', () => {
    for (const text of HUMAN_MAIL_PROSE) expect(mailWarnings(text), text).toEqual([]);
  });

  it('메일 장르가 아니면 같은 문장도 경고하지 않는다', () => {
    for (const genre of ['일반', '보고서', '논문'] as const) expect(mailWarnings(GREETING_MAIL, genre), genre).toEqual([]);
  });
});
