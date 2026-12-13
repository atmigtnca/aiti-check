import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const mailWarnings = (text: string) =>
  analyze(text, '메일').warnings.filter((warning) => warning.id === 'M-MAIL-FORMULA');

describe('메일 인사말 호칭 띄어쓰기', () => {
  it('이름과 님 사이에 공백이 있어도 인사말을 형식 문장으로 센다', () => {
    const text = '안녕하세요, 홍길동 님. 확인 부탁드립니다. 회신 주시면 감사하겠습니다. 검토해 주시기 바랍니다.';
    expect(mailWarnings(text)).toMatchObject([{ id: 'M-MAIL-FORMULA', value: 4 }]);
  });

  it('직함과 님 사이에 공백이 있어도 인사말을 형식 문장으로 센다', () => {
    const text = '안녕하세요, 담당자 님. 확인 부탁드립니다. 회신 주시면 감사하겠습니다. 검토해 주시기 바랍니다.';
    expect(mailWarnings(text)).toMatchObject([{ id: 'M-MAIL-FORMULA', value: 4 }]);
  });

  it('붙여 쓴 호칭의 인사말도 그대로 형식 문장으로 센다', () => {
    const text = '안녕하세요, 홍길동님. 확인 부탁드립니다. 회신 주시면 감사하겠습니다. 검토해 주시기 바랍니다.';
    expect(mailWarnings(text)).toMatchObject([{ id: 'M-MAIL-FORMULA', value: 4 }]);
  });

  it('구체적인 내용을 담은 메일은 띄어 쓴 호칭이 있어도 경고하지 않는다', () => {
    const text = '안녕하세요, 홍길동 님. 회의 자료 전달드립니다. 확인 부탁드립니다. 3시 회의에서 뵙겠습니다.';
    expect(mailWarnings(text)).toEqual([]);
  });
});
