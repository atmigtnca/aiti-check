import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { FACT_LIMITS, protectedFactKindLabels, protectedFactLines, protectedFacts } from '../src/prompt/protectedFacts';
import { focusPrompt } from '../src/prompt/focusPrompt';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { PROMPT_QUALITY_SAMPLES } from './promptQualityCorpus';

describe('프롬프트가 지킬 사실 뽑기', () => {
  it('단위·날짜·범위·소수·어림 부호를 수치 하나로 묶는다', () => {
    const facts = protectedFacts('지난해 매출은 12% 늘었다. 2019년부터 2023년까지 1,200억 원을 썼다. 오차는 ±3.1%포인트다.');
    expect(facts.numbers).toEqual(['12%', '2019년부터 2023년까지', '1,200억 원', '±3.1%포인트']);
  });

  it('한글로 쓴 분까지 이어진 시각과 기간을 통째로 남긴다', () => {
    expect(protectedFacts('세 시 삼십 분에 만나자.').numbers).toEqual(['세 시 삼십 분']);
    expect(protectedFacts('두 시간 삼십 분이 걸렸다.').numbers).toEqual(['두 시간 삼십 분']);
    expect(protectedFacts('3시 삼십 분에 문이 열린다.').numbers).toEqual(['3시 삼십 분']);
    expect(protectedFacts('한 시간 삼십 분이 걸렸다.').numbers).toEqual(['한 시간 삼십 분']);
    expect(protectedFacts('1시간 삼십 분이 걸렸다.').numbers).toEqual(['1시간 삼십 분']);
    expect(protectedFacts('오후 세 시 삼십 분에 만난다.').numbers).toEqual(['오후 세 시 삼십 분']);
    expect(protectedFacts('세 시 삼십 분 십 초에 문이 열린다.').numbers).toEqual(['세 시 삼십 분 십 초']);
  });

  it('날짜와 시각 범위를 통째로 남긴다', () => {
    expect(protectedFacts('수업은 10시부터 11시까지 이어진다.').numbers).toEqual(['10시부터 11시까지']);
    expect(protectedFacts('접수는 3월 15일부터 16일까지다.').numbers).toEqual(['3월 15일부터 16일까지']);
    expect(protectedFacts('기간은 2024-03-15부터 2024-03-20까지다.').numbers).toEqual(['2024-03-15부터 2024-03-20까지']);
    expect(protectedFacts('회의는 세 시부터 네 시까지 이어진다.').numbers).toEqual(['세 시부터 네 시까지']);
    expect(protectedFacts('행사는 3월 15일 오후 3시부터 16일 오전 9시까지다.').numbers).toEqual([
      '3월 15일 오후 3시부터 16일 오전 9시까지',
    ]);
    expect(protectedFacts('기간은 2024년 3월부터 2024년 5월까지다.').numbers).toEqual(['2024년 3월부터 2024년 5월까지']);
    expect(protectedFacts('수업은 10시부터 11시 30분까지 이어진다.').numbers).toEqual(['10시부터 11시 30분까지']);
    expect(protectedFacts('접수는 2024년 3월 15일부터 16일까지다.').numbers).toEqual([
      '2024년 3월 15일부터 16일까지',
    ]);
  });

  it('부터만 있거나 까지만 있는 말은 범위로 묶지 않는다', () => {
    expect(protectedFacts('접수는 3월 15일부터다.').numbers).toEqual(['3월 15일']);
    expect(protectedFacts('10시에 만나 11시에 헤어졌다.').numbers).toEqual(['10시', '11시']);
    expect(protectedFacts('세 시에 만나 네 시에 헤어졌다.').numbers).toEqual(['세 시', '네 시']);
  });

  it('시간·거리·개수 단위와 한 자리 수의 단위를 그대로 남긴다', () => {
    const facts = protectedFacts('0시 10분에 출발해 5킬로를 걸었고, 3가지 안을 비교했다.');
    expect(facts.numbers).toEqual(['0시 10분', '5킬로', '3가지']);
  });

  it('오전 오후가 없는 시각도 분·초·반까지 통째로 남긴다', () => {
    expect(protectedFacts('12시 30분에 점심을 먹었다.').numbers).toEqual(['12시 30분']);
    expect(protectedFacts('9시 5분 30초에 문이 열렸다.').numbers).toEqual(['9시 5분 30초']);
    expect(protectedFacts('3시 반에 만나기로 했다.').numbers).toEqual(['3시 반']);
    expect(protectedFacts('오후 3시 반에 만난다.').numbers).toEqual(['오후 3시 반']);
  });

  it('날짜 뒤에 붙은 오전 오후 없는 시각도 통째로 남긴다', () => {
    expect(protectedFacts('행사는 2024년 3월 15일 3시 30분에 열린다.').numbers).toEqual(['2024년 3월 15일 3시 30분']);
    expect(protectedFacts('접수는 3월 15일 3시 30분에 끝난다.').numbers).toEqual(['3월 15일 3시 30분']);
    expect(protectedFacts('마감은 2024-03-15 3시 30분이다.').numbers).toEqual(['2024-03-15 3시 30분']);
  });

  it('단위가 이어진 기간과 반을 통째로 남긴다', () => {
    expect(protectedFacts('소요 시간은 1시간 30분이다.').numbers).toEqual(['1시간 30분']);
    expect(protectedFacts('2시간 30분 동안 논의했다.').numbers).toEqual(['2시간 30분']);
    expect(protectedFacts('1시간 반이 걸렸다.').numbers).toEqual(['1시간 반']);
    expect(protectedFacts('3시간 반 동안 준비했다.').numbers).toEqual(['3시간 반']);
    expect(protectedFacts('기간은 2일 3시간이다.').numbers).toEqual(['2일 3시간']);
    expect(protectedFacts('1년 3개월이 지났다.').numbers).toEqual(['1년 3개월']);
    expect(protectedFacts('30분간 쉬었다.').numbers).toEqual(['30분간']);
  });

  it('한글로 쓴 시각과 기간의 반도 떼지 않고 남긴다', () => {
    expect(protectedFacts('세 시 반에 만나자.').numbers).toEqual(['세 시 반']);
    expect(protectedFacts('한 시간 반이 걸렸다.').numbers).toEqual(['한 시간 반']);
    expect(protectedFacts('두 시간 반이 걸렸다.').numbers).toEqual(['두 시간 반']);
    expect(protectedFacts('한 시간 30분이 걸렸다.').numbers).toEqual(['한 시간 30분']);
  });

  it('오후를 붙인 시간 길이와 반복 표현을 시각으로 세지 않는다', () => {
    expect(protectedFacts('오후 3시간 동안 진행했다.').numbers).toEqual(['3시간']);
    expect(protectedFacts('같은 동작을 3시간 반복했다.').numbers).toEqual(['3시간']);
    expect(protectedFacts('소요 시간은 3시간이었다.').numbers).toEqual(['3시간']);
  });

  it('따옴표 모양과 상관없이 인용한 말을 그대로 뽑는다', () => {
    const facts = protectedFacts('그는 "먼저 확인"이라고 했고, “다음 주”라며 「천천히」를 덧붙였다.');
    expect(facts.quotes).toEqual(['"먼저 확인"', '“다음 주”', '「천천히」']);
  });

  it('인용 안의 수치는 인용으로만 남겨 같은 사실을 두 번 적지 않는다', () => {
    const facts = protectedFacts('그는 "3명이 참석했다"고 말했다.');
    expect(facts.quotes).toEqual(['"3명이 참석했다"']);
    expect(facts.numbers).toEqual([]);
  });

  it('영문 표기는 대문자나 숫자가 든 것만 뽑고 그 안의 숫자를 따로 세지 않는다', () => {
    const facts = protectedFacts('ESG 경영과 ChatGPT, GPT-4를 함께 봤고 gpt와 ok는 뺐다.');
    expect(facts.terms).toEqual(['ESG', 'ChatGPT', 'GPT-4']);
    expect(facts.numbers).toEqual([]);
  });

  it('같은 값을 한 번만 남기고, 목록 표시용 한 자리 수는 뽑지 않는다', () => {
    const facts = protectedFacts('1) 첫째는 12%다. 2) 둘째도 12%다. 3) 셋째는 12%다.');
    expect(facts.numbers).toEqual(['12%']);
  });

  it('수치·인용·영문 표기가 많은 글도 정해진 개수까지만 적고 나머지 수를 밝힌다', () => {
    const many = Array.from({ length: 30 }, (_, index) => `${index + 1}%`).join(' ');
    const facts = protectedFacts(many);
    expect(facts.numbers).toHaveLength(30);
    const line = protectedFactLines(many)[0];
    expect((line.match(/%/g) ?? []).length).toBe(FACT_LIMITS.numbers);
    expect(line).toContain(`외 ${30 - FACT_LIMITS.numbers}개`);
  });

  it('이모지 뒤에 오는 인용과 수치도 제자리에서 뽑는다', () => {
    const facts = protectedFacts('😀 그는 "3명 참석"이라고 했고 12%를 강조했다.');
    expect(facts.quotes).toEqual(['"3명 참석"']);
    expect(facts.numbers).toEqual(['12%']);
  });

  it('한글로 쓴 곱과 비율과 돈과 인원을 수치 하나로 묶는다', () => {
    expect(protectedFacts('직원 수가 두 배로 늘었고 매출은 절반으로 줄었다.').numbers).toEqual(['두 배', '절반']);
    expect(protectedFacts('예산은 삼백만 원이고 점수는 십 퍼센트 올랐다.').numbers).toEqual(['삼백만 원', '십 퍼센트']);
    expect(protectedFacts('두 사람이 한 번 더 왔고 백만 명이 시청했다.').numbers).toEqual(['두 사람', '한 번', '백만 명']);
  });

  it('범위와 분수는 조각내지 않고 수치 하나로 남긴다', () => {
    expect(protectedFacts('범위는 3~5개이고 비율은 1/2이며 3분의 1이 남았다.').numbers).toEqual(['3~5개', '1/2', '3분의 1']);
  });

  it('이번 주와 일주일과 일상은 한글 수치로 세지 않는다', () => {
    expect(protectedFacts('이번 주 일상 이야기다. 일주일 뒤에 본다.').numbers).toEqual([]);
  });

  it('지킬 사실이 없는 글에는 빈 줄을 만들지 않는다', () => {
    expect(protectedFacts('오늘은 비가 온다.')).toEqual({ numbers: [], quotes: [], terms: [], contacts: [] });
    expect(protectedFactLines('오늘은 비가 온다.')).toEqual([]);
  });

  it('긴 날짜와 시각을 조각내지 않고 하나로 남긴다', () => {
    expect(protectedFacts('행사는 2024년 3월 15일 오후 3시 30분에 열린다.').numbers).toEqual(['2024년 3월 15일 오후 3시 30분']);
    expect(protectedFacts('마감은 2024-03-15이고 접수는 3월 15일부터다.').numbers).toEqual(['2024-03-15', '3월 15일']);
  });

  it('오전 오후를 떼지 않고 개월간을 개로 조각내지 않는다', () => {
    expect(protectedFacts('회의는 오전 9시부터 오후 6시까지 이어졌고 3개월간 준비했다.').numbers).toEqual([
      '오전 9시부터 오후 6시까지',
      '3개월간',
    ]);
    expect(protectedFacts('준비 기간은 3개월이었다.').numbers).toEqual(['3개월']);
    expect(protectedFacts('소요 시간은 3시간이었다.').numbers).toEqual(['3시간']);
  });

  it('전화번호와 메일 주소를 연락처로 통째로 남긴다', () => {
    const facts = protectedFacts('연락처는 010-1234-5678이고 주소는 hong@example.com이다.');
    expect(facts.contacts).toEqual(['010-1234-5678', 'hong@example.com']);
    expect(facts.numbers).toEqual([]);
    expect(facts.terms).toEqual([]);
    expect(protectedFacts('전화 02-123-4567로 연락한다.').contacts).toEqual(['02-123-4567']);
  });

  it('주소 링크를 통째로 남기고 문장 끝 마침표는 떼어 낸다', () => {
    expect(protectedFacts('자료는 https://example.com/reports/2024에서 받았고 www.example.org/guide를 봤다.').contacts).toEqual([
      'https://example.com/reports/2024',
      'www.example.org/guide',
    ]);
    expect(protectedFacts('자료는 https://example.com/a.').contacts).toEqual(['https://example.com/a']);
    expect(protectedFacts('자료는 https://www.example.com/a를 참고했다.').contacts).toEqual(['https://www.example.com/a']);
  });

  it('비율은 시계 시각으로 세지 않고 인용 안 연락처는 인용으로만 남긴다', () => {
    expect(protectedFacts('가격은 3.15달러이고 비율은 1:2다.').numbers).toEqual(['3.15달러', '1:2']);
    const quoted = protectedFacts('그는 "연락처는 010-1234-5678"이라고 적었다.');
    expect(quoted.quotes).toEqual(['"연락처는 010-1234-5678"']);
    expect(quoted.contacts).toEqual([]);
    expect(quoted.numbers).toEqual([]);
  });

  it('연락처에만 있는 글도 지킬 사실 줄에 연락처를 적는다', () => {
    expect(protectedFactLines('연락처는 010-1234-5678이다.')).toEqual(['- 원문의 연락처·주소: 010-1234-5678']);
  });

  it('억·만·조 규모가 이어진 돈과 인원을 수치 하나로 묶는다', () => {
    expect(protectedFacts('인구는 1억 2천만 명이고 예산은 3조 5천억 원이며 인원은 2만 3천 명이다.').numbers).toEqual([
      '1억 2천만 명',
      '3조 5천억 원',
      '2만 3천 명',
    ]);
    expect(protectedFacts('수입은 1억2천만 원이다.').numbers).toEqual(['1억2천만 원']);
    expect(protectedFacts('돈은 3조 원이다.').numbers).toEqual(['3조 원']);
  });

  it('통화 기호를 수치에서 떼지 않고 남긴다', () => {
    expect(protectedFacts('수입은 ₩1,234,567이고 가격은 $1,234.56이며 수수료는 €500이다.').numbers).toEqual([
      '₩1,234,567',
      '$1,234.56',
      '€500',
    ]);
  });

  it('하이픈 범위는 단위가 붙을 때만 묶고 뺄셈은 묶지 않는다', () => {
    expect(protectedFacts('인원은 3-5명이고 증가율은 10-20%이며 기간은 2024-2026년이다.').numbers).toEqual([
      '3-5명',
      '10-20%',
      '2024-2026년',
    ]);
    expect(protectedFacts('뺄셈은 3-5를 계산한다.').numbers).toEqual([]);
    expect(protectedFacts('마감은 2024-03-15이다.').numbers).toEqual(['2024-03-15']);
  });

  it('한글로 쓴 분수도 분수 하나로 남기고 분으로 조각내지 않는다', () => {
    expect(protectedFacts('분수는 삼분의 일이고 나머지는 이분의 일이며 사분의 삼이다.').numbers).toEqual([
      '삼분의 일',
      '이분의 일',
      '사분의 삼',
    ]);
  });

  it('영하와 마이너스 말과 빠진 단위까지 수치에 붙여 남긴다', () => {
    expect(protectedFacts('기온은 영하 10도였고 차이는 마이너스 3도이며 물은 2리터이고 거리는 5킬로미터이고 온도는 36.5°C이다.').numbers).toEqual([
      '영하 10도',
      '마이너스 3도',
      '2리터',
      '5킬로미터',
      '36.5°C',
    ]);
  });

  it('비율과 연월을 한 항목으로 남기고 시계 시각은 그대로 둔다', () => {
    expect(protectedFacts('화면 비율은 16:9이고 출시는 2024년 3월에 했으며 점수는 3:2로 이겼다.').numbers).toEqual([
      '16:9',
      '2024년 3월',
      '3:2',
    ]);
    expect(protectedFacts('시간은 14:30이다.').numbers).toEqual(['14:30']);
  });

  it('공백으로 나눈 국제 전화번호와 국내 전화번호도 연락처로 남긴다', () => {
    expect(protectedFacts('전화는 +82 10-1234-5678이다.').contacts).toEqual(['+82 10-1234-5678']);
    expect(protectedFacts('전화는 010 1234 5678이다.').contacts).toEqual(['010 1234 5678']);
    expect(protectedFacts('전화는 010 1234 5678이다.').numbers).toEqual([]);
  });

  it('만 나이의 만을 수치로 세지 않고 조 단위 돈은 남긴다', () => {
    expect(protectedFacts('나이는 만 24세이다.').numbers).toEqual(['24세']);
  });

  it('영상과 한글로 쓴 부호 수치도 부호까지 남긴다', () => {
    expect(protectedFacts('기온은 영상 3도였다.').numbers).toEqual(['영상 3도']);
    expect(protectedFacts('기온은 영하 삼 도였다.').numbers).toEqual(['영하 삼 도']);
    expect(protectedFacts('기온은 영상 오 도였다.').numbers).toEqual(['영상 오 도']);
    expect(protectedFacts('적자는 마이너스 일억 원이다.').numbers).toEqual(['마이너스 일억 원']);
    expect(protectedFacts('기온은 영하 이십 도였다.').numbers).toEqual(['영하 이십 도']);
  });

  it('한글로 쓴 킬로미터와 센티미터와 리터도 단위까지 남긴다', () => {
    expect(protectedFacts('거리는 십이 킬로미터였다.').numbers).toEqual(['십이 킬로미터']);
    expect(protectedFacts('길이는 삼 센티미터였다.').numbers).toEqual(['삼 센티미터']);
    expect(protectedFacts('물은 두 리터였다.').numbers).toEqual(['두 리터']);
  });

  it('자정과 정오도 이름 시각으로 통째로 남긴다', () => {
    expect(protectedFacts('회의는 자정에 시작해 정오에 끝난다.').numbers).toEqual(['자정', '정오']);
    expect(protectedFacts('자정 십이 시에 만났다.').numbers).toEqual(['자정 십이 시']);
    expect(protectedFacts('정오 열두 시 반에 만났다.').numbers).toEqual(['정오 열두 시 반']);
    expect(protectedFacts('정오 12시 30분에 만났다.').numbers).toEqual(['정오 12시 30분']);
    expect(protectedFacts('행사는 자정부터 정오까지 이어진다.').numbers).toEqual(['자정부터 정오까지']);
  });

  it('영문 통화 표기도 통째로 수치로 남긴다', () => {
    expect(protectedFacts('가격은 US$100이다.').numbers).toEqual(['US$100']);
    expect(protectedFacts('가격은 US$100이다.').terms).toEqual([]);
    expect(protectedFacts('수수료는 US$1,234.56이다.').numbers).toEqual(['US$1,234.56']);
    expect(protectedFacts('가격은 USD 100이다.').numbers).toEqual(['USD 100']);
    expect(protectedFacts('가격은 USD 100이다.').terms).toEqual([]);
    expect(protectedFacts('수수료는 EUR 500이다.').numbers).toEqual(['EUR 500']);
  });

  it('도로명 주소도 건물번호까지 연락처로 통째로 남긴다', () => {
    expect(protectedFacts('주소는 세종대로 123이다.').contacts).toEqual(['세종대로 123']);
    expect(protectedFacts('주소는 세종대로 123이다.').numbers).toEqual([]);
    expect(protectedFacts('주소는 서울특별시 중구 테헤란로 152이다.').contacts).toEqual(['테헤란로 152']);
    expect(protectedFacts('주소는 세종대로 123-45이다.').contacts).toEqual(['세종대로 123-45']);
    expect(protectedFacts('주소는 테헤란로 152번지이다.').contacts).toEqual(['테헤란로 152번지']);
  });

  it('방향 조사 뒤에 오는 개수는 도로명 주소로 세지 않는다', () => {
    expect(protectedFacts('서울로 3시간 걸렸다.').contacts).toEqual([]);
    expect(protectedFacts('서울로 3시간 걸렸다.').numbers).toEqual(['3시간']);
    expect(protectedFacts('학교로 3학년에 입학했다.').contacts).toEqual([]);
    expect(protectedFacts('학교로 3학년에 입학했다.').numbers).toEqual(['3학년']);
  });

  it('백점 만점의 만점과 일도라는 부사는 수치로 세지 않는다', () => {
    expect(protectedFacts('점수는 백점 만점이다.').numbers).toEqual(['백점']);
    expect(protectedFacts('그는 일도 모른다.').numbers).toEqual([]);
  });
});

describe('프롬프트에 지킬 사실 넣기', () => {
  const doc = '지난해 판매는 12% 늘었다. 담당자는 "지방 국도가 문제"라고 말했다.';
  const prompt = rewritePrompt(analyze(doc, '보고서'));

  it('[지킬 것]에 원문의 수치와 인용을 그대로 적는다', () => {
    expect(prompt).toContain('- 원문의 수치·날짜: 12%');
    expect(prompt).toContain('- 원문의 인용: "지방 국도가 문제"');
  });

  it('출력 전 확인에 적어 둔 표기를 남겼는지 묻는다', () => {
    expect(prompt).toContain('- 위에 적은 수치·날짜·인용: 원문 그대로 남겼는가');
  });

  it('한글로 쓴 수치도 지킬 것 목록과 출력 전 확인에 들어간다', () => {
    const spelled = rewritePrompt(analyze('지난해 매출은 삼백만 원이었고 직원 수는 두 배로 늘었다. 결론적으로 효과적입니다.', '보고서'));
    expect(spelled).toContain('- 원문의 수치·날짜: 삼백만 원, 두 배');
    expect(spelled).toContain('- 위에 적은 수치·날짜: 원문 그대로 남겼는가');
  });

  it('날짜와 연락처도 지킬 것 목록에 통째로 들어간다', () => {
    const withFacts = rewritePrompt(analyze('마감은 2024-03-15이고 연락처는 010-1234-5678입니다. 결론적으로 효과적입니다.', '보고서'));
    expect(withFacts).toContain('- 원문의 수치·날짜: 2024-03-15');
    expect(withFacts).toContain('- 원문의 연락처·주소: 010-1234-5678');
    expect(withFacts).toContain('- 위에 적은 수치·날짜·연락처·주소: 원문 그대로 남겼는가');
  });

  it('연락처만 있는 글의 확인 줄은 연락처·주소만 짚는다', () => {
    const mailOnly = rewritePrompt(analyze('문의는 hong@example.com으로 보내 주세요. 결론적으로 효과적입니다.', '일반'));
    expect(mailOnly).toContain('- 원문의 연락처·주소: hong@example.com');
    expect(mailOnly).toContain('- 위에 적은 연락처·주소: 원문 그대로 남겼는가');
    expect(mailOnly).not.toContain('위에 적은 수치');
  });

  it('영문 표기만 있는 글의 확인 줄은 그 종류만 짚는다', () => {
    const termOnly = rewritePrompt(analyze('이 도구는 ChatGPT와 함께 씁니다. 결론적으로 효과적입니다.', '일반'));
    expect(termOnly).toContain('- 위에 적은 영문 표기: 원문 그대로 남겼는가');
    expect(termOnly).not.toContain('위에 적은 수치');
  });

  it('지킬 사실 종류 이름은 종류 순서대로 돌려준다', () => {
    expect(protectedFactKindLabels('지난해 매출은 12% 늘었다. 그는 "지방 국도가 문제"라고 말했다. 도구는 ChatGPT를 썼고 문의는 hong@example.com이다.')).toEqual([
      '수치·날짜',
      '인용',
      '영문 표기',
      '연락처·주소',
    ]);
    expect(protectedFactKindLabels('오늘은 비가 온다.')).toEqual([]);
  });

  it('지킬 사실이 없는 글에는 수치·인용 줄과 확인 줄을 넣지 않는다', () => {
    const plain = rewritePrompt(analyze('결론적으로 이 교육은 효과적입니다.', '일반'));
    expect(plain).not.toContain('원문의 수치·날짜');
    expect(plain).not.toContain('원문의 인용');
    expect(plain).not.toContain('위에 적은 수치');
  });

  it('오전 오후 없는 시각과 이어진 기간도 지킬 것 목록에 통째로 들어간다', () => {
    const withClock = rewritePrompt(analyze('회의는 0시 10분에 시작해 1시간 30분이 걸렸다. 결론적으로 효과적입니다.', '보고서'));
    expect(withClock).toContain('- 원문의 수치·날짜: 0시 10분, 1시간 30분');
  });

  it('시각 범위와 한글 분도 지킬 것 목록에 통째로 들어간다', () => {
    const withRange = rewritePrompt(
      analyze('수업은 10시부터 11시까지 이어지고 세 시 삼십 분에 끝난다. 결론적으로 효과적입니다.', '보고서'),
    );
    expect(withRange).toContain('- 원문의 수치·날짜: 10시부터 11시까지, 세 시 삼십 분');
  });

  it('유니코드 마이너스로 쓴 음수와 마이너스 범위를 부호째 남긴다', () => {
    expect(protectedFacts('기온은 −3.5도였다.').numbers).toEqual(['−3.5도']);
    expect(protectedFacts('기온은 −3도에서 −5도 사이였다.').numbers).toEqual(['−3도', '−5도']);
    expect(protectedFacts('오차는 −3~−5도였다.').numbers).toEqual(['−3~−5도']);
    expect(protectedFacts('수입은 −1,200억 원 줄었다.').numbers).toEqual(['−1,200억 원']);
  });

  it('숫자 사이 마이너스는 새 음수 범위로 묶지 않는다', () => {
    expect(protectedFacts('3−5개씩 나눴다.').numbers).toEqual(['5개']);
  });

  it('아스키 하이픈 음수도 부호째 남기고 복합 규모와 분수에도 붙인다', () => {
    expect(protectedFacts('기온은 -3.5도였다.').numbers).toEqual(['-3.5도']);
    expect(protectedFacts('기온은 -3도에서 -5도 사이였다.').numbers).toEqual(['-3도', '-5도']);
    expect(protectedFacts('오차는 -3~-5도였다.').numbers).toEqual(['-3~-5도']);
    expect(protectedFacts('적자는 -500만원이고 변화량은 -2.5%이며 수량은 -3개이다.').numbers).toEqual([
      '-500만원',
      '-2.5%',
      '-3개',
    ]);
    expect(protectedFacts('수입은 -1억 5천만원 줄었다.').numbers).toEqual(['-1억 5천만원']);
    expect(protectedFacts('수입은 −1억 5천만원 줄었다.').numbers).toEqual(['−1억 5천만원']);
    expect(protectedFacts('온도는 -1/2도였다.').numbers).toEqual(['-1/2도']);
    expect(protectedFacts('적자는 −2분의 1이었다.').numbers).toEqual(['−2분의 1']);
    expect(protectedFacts('기온은 －3도였다.').numbers).toEqual(['－3도']);
  });

  it('하이픈이 음수가 아닌 꼴은 부호로 붙이지 않는다', () => {
    expect(protectedFacts('인원은 3-5명이다.').numbers).toEqual(['3-5명']);
    expect(protectedFacts('기간은 2024-03-15이다.').numbers).toEqual(['2024-03-15']);
    expect(protectedFacts('목록은 - 3개가 남았다.').numbers).toEqual(['3개']);
    expect(protectedFacts('값은-3도였다.').numbers).toEqual(['3도']);
  });

  it('아스키 하이픈 음수가 프롬프트 지킬 것 목록에 부호째 들어간다', () => {
    const prompt = rewritePrompt(analyze('기온은 -3.5도였다. 결론적으로 효과적입니다.', '보고서'));
    expect(prompt).toContain('- 원문의 수치·날짜: -3.5도');
  });

  it('전각 숫자를 원문 글자 그대로 수치·날짜·시각으로 남긴다', () => {
    expect(protectedFacts('수입은 ２０２４년에 늘었다.').numbers).toEqual(['２０２４년']);
    expect(protectedFacts('접수는 ２０２４년 ３월 １５일에 시작했다.').numbers).toEqual(['２０２４년 ３월 １５일']);
    expect(protectedFacts('회의는 ９시 ３０분에 시작했다.').numbers).toEqual(['９시 ３０분']);
    expect(protectedFacts('매출은 １２％ 늘었다.').numbers).toEqual(['１２％']);
  });

  it('음수와 전각 숫자가 프롬프트 지킬 것 목록에 부호와 글자 그대로 들어간다', () => {
    const prompt = rewritePrompt(analyze('기온은 −3.5도였고 수입은 ２０２４년에 늘었다. 결론적으로 효과적입니다.', '보고서'));
    expect(prompt).toContain('- 원문의 수치·날짜: −3.5도, ２０２４년');
  });

  it('복합 규모와 통화 기호도 지킬 것 목록에 통째로 들어간다', () => {
    const prompt = rewritePrompt(analyze('인구는 1억 2천만 명이고 수입은 ₩1,234,567이다. 결론적으로 효과적입니다.', '보고서'));
    expect(prompt).toContain('- 원문의 수치·날짜: 1억 2천만 명, ₩1,234,567');
  });

  it('한 문장 프롬프트에도 그 문장의 수치와 인용을 적는다', () => {
    const focus = focusPrompt({ sentence: '매출은 12% 늘었고 "회복"이라는 말도 나왔다.', items: [] });
    expect(focus).toContain('- 이 문장의 수치·날짜: 12%');
    expect(focus).toContain('- 이 문장의 인용: "회복"');
  });

  it('전각으로 쓴 전화번호와 메일과 웹 주소도 연락처로 남긴다', () => {
    expect(protectedFacts('전화는 ０１０-１２３４-５６７８이다.').contacts).toEqual(['０１０-１２３４-５６７８']);
    expect(protectedFacts('메일은 ｈｏｎｇ＠example.com이다.').contacts).toEqual(['ｈｏｎｇ＠example.com']);
    expect(protectedFacts('자료는 ｈｔｔｐｓ：／／example.com／reports이다.').contacts).toEqual([
      'ｈｔｔｐｓ：／／example.com／reports',
    ]);
  });

  it('전각 영문 표기도 원문 글자 그대로 영문 표기로 남긴다', () => {
    expect(protectedFacts('코드는 ＡＢＣＤ-1234이다.').terms).toEqual(['ＡＢＣＤ-1234']);
  });

  it('사회라는 명사는 한글 수치로 세지 않고 만이라는 조사도 수치로 세지 않는다', () => {
    expect(protectedFacts('이는 현대 사회에서 매우 중요한 역할을 합니다.').numbers).toEqual([]);
    expect(protectedFacts('이 사회는 복잡하다.').numbers).toEqual([]);
    expect(protectedFacts('삼년 만에 돌아왔다.').numbers).toEqual(['삼년']);
  });

  it('부호 한글 수치와 이름 시각과 영문 통화와 도로명 주소가 지킬 것 목록에 통째로 들어간다', () => {
    const prompt = rewritePrompt(
      analyze('기온은 영상 3도였고 회의는 자정에 시작하며 가격은 US$100이고 주소는 세종대로 123이다. 결론적으로 효과적입니다.', '보고서'),
    );
    expect(prompt).toContain('- 원문의 수치·날짜: 영상 3도, 자정, US$100');
    expect(prompt).toContain('- 원문의 연락처·주소: 세종대로 123');
  });

  it('복합 단위 꼬리는 통째로 묶고 킬로만 쓴 줄은 종전대로 둔다', () => {
    expect(protectedFacts('무게는 70킬로그램이고 면적은 3.5제곱킬로미터이며 파일은 512킬로바이트다.').numbers).toEqual([
      '70킬로그램',
      '3.5제곱킬로미터',
      '512킬로바이트',
    ]);
    expect(protectedFacts('0시 10분에 출발해 5킬로를 걸었다.').numbers).toEqual(['0시 10분', '5킬로']);
  });

  it('낯익지 않은 단위도 수치와 함께 통째로 남긴다', () => {
    expect(protectedFacts('화면은 15인치이고 거리는 6피트이며 5마일을 걸었다.').numbers).toEqual(['15인치', '6피트', '5마일']);
    expect(protectedFacts('물은 15밀리리터가 남았고 영상은 300메가바이트이며 면적은 85제곱미터다.').numbers).toEqual([
      '15밀리리터',
      '300메가바이트',
      '85제곱미터',
    ]);
    expect(protectedFacts('부피는 2세제곱미터이고 카메라는 256기가바이트다.').numbers).toEqual(['2세제곱미터', '256기가바이트']);
  });

  it('풀이 쓴 수치도 복합 단위 꼬리를 통째로 남긴다', () => {
    expect(protectedFacts('무게는 칠십 킬로그램이다.').numbers).toEqual(['칠십 킬로그램']);
  });

  it('하이픈으로 이은 수치 사슬은 조각으로 가르지 않고 하나로 남긴다', () => {
    expect(protectedFacts('계좌는 110-123-456789이고 카드 번호는 1234-5678-9012-3456이다.').numbers).toEqual([
      '110-123-456789',
      '1234-5678-9012-3456',
    ]);
    expect(protectedFacts('사업자등록번호는 123-45-67890이다.').numbers).toEqual(['123-45-67890']);
  });

  it('영문 규모 단어까지 함께 지킬 수치로 남긴다', () => {
    expect(protectedFacts('It sold 1.2 million units and earned 4.5 billion dollars.').numbers).toEqual([
      '1.2 million',
      '4.5 billion',
    ]);
  });

  it('고정 표본의 프롬프트에 붙는 사실 줄은 600자 안쪽이다', () => {
    for (const sample of PROMPT_QUALITY_SAMPLES) {
      const lines = protectedFactLines(sample.ai);
      expect(lines.join('\n').length, sample.label).toBeLessThanOrEqual(600);
      for (const line of lines) expect(rewritePrompt(analyze(sample.ai, '일반'))).toContain(line);
    }
  });
});
