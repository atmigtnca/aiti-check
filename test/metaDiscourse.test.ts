import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import { rewritePrompt } from '../src/prompt/rewritePrompt';
import { MarkdownReportExport } from '../src/prompt/exportTemplate';
import { AI_BLOG_PROSE, HUMAN_BLOG_PROSE, HUMAN_PROSE } from './qualityCorpus';
import { AI_TEASER_PROSE, HUMAN_QUESTION_PROSE } from './metaQuestionCorpus';

const metaWarnings = (text: string) => analyze(text).warnings.filter((warning) => warning.id.startsWith('M-META'));

describe('블로그 인사말·마무리 인사 경고', () => {
  it('첫 문단의 도입 인사말과 예고를 문장 수와 함께 짚는다', () => {
    const warnings = metaWarnings('오늘은 재테크 초보자를 위한 습관을 정리해 보겠습니다. 수입과 지출을 기록한다. 비상금을 마련한다.');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ id: 'M-META-OPEN', value: 1 });
    expect(warnings[0].message).toContain('첫 내용부터 시작합니다');
  });

  it('첫 문단이 아닌 곳의 같은 문장은 짚지 않는다', () => {
    const text = '수입과 지출을 기록한다.\n\n이번 글에서는 기록 방법을 알아보겠습니다. 비상금을 마련한다.';
    expect(metaWarnings(text)).toEqual([]);
  });

  it('마지막 두 문장의 마무리 인사와 댓글 부탁을 짚는다', () => {
    const text = '본문이다. 확인해 보자. 지금까지 방법을 알아보았습니다. 여러분의 생각은 어떠신가요? 댓글로 알려 주세요.';
    const warnings = metaWarnings(text);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ id: 'M-META-CLOSE', value: 2 });
    expect(warnings[0].message).toContain('마지막 내용 문장으로 끝냅니다');
  });

  it('마지막 문단이라도 끝에서 세 번째 이전 문장은 마무리 인사로 보지 않는다', () => {
    const text = '본문이다.\n\n지금까지 방법을 알아보았습니다. 다음으로 예외를 확인한다. 마지막으로 한계를 적는다.';
    expect(metaWarnings(text)).toEqual([]);
  });

  it('인사말이 없는 사람이 쓴 블로그 표본에는 경고를 만들지 않는다', () => {
    for (const text of HUMAN_BLOG_PROSE) expect(metaWarnings(text)).toEqual([]);
  });

  it('AI 블로그 표본은 모두 인사말 경고로 짚는다', () => {
    for (const text of AI_BLOG_PROSE) {
      expect(analyze(text).warnings.some((warning) => warning.id.startsWith('M-META'))).toBe(true);
    }
  });

  it('도입에서 군더더기 예고의 흔한 변형을 모두 짚는다', () => {
    const openers = [
      '오늘은 2026년 예산 편성 요령을 다뤄 보겠습니다.',
      '이번 편에서는 회의록 쓰는 법을 정리해 봤습니다.',
      '본 포스팅에서는 첫 출근 준비를 소개해 드리겠습니다.',
      '지금부터 장보기 요령을 짚어 볼까요?',
      '함께 알아볼까요?',
      '안녕하세요, 여러분. 예산 이야기를 시작한다.',
    ];
    for (const opener of openers) {
      const warnings = metaWarnings(`${opener} 예산은 분기마다 다시 짠다. 남은 돈은 다음 달로 넘긴다.`);
      expect(warnings.map((warning) => warning.id), opener).toEqual(['M-META-OPEN']);
    }
  });

  it('두 문장이 함께 예고하면 도입 문장 수를 합쳐 센다', () => {
    const text = '안녕하세요, 여러분. 오늘은 예산 편성 요령을 알아보겠습니다. 예산은 분기마다 다시 짠다.';
    const [warning] = metaWarnings(text);
    expect(warning).toMatchObject({ id: 'M-META-OPEN', value: 2 });
  });

  it('마무리에서 흔한 변형을 모두 짚는다', () => {
    const closers = [
      '이상으로 예산 편성 이야기를 마치겠습니다.',
      '도움이 되셨다면 공감과 댓글 부탁드립니다.',
      '다음 글에서 만나요.',
      '궁금한 점은 댓글로 남겨 주세요.',
      '여러분은 어떻게 생각하시나요?',
    ];
    for (const closer of closers) {
      const warnings = metaWarnings(`예산은 분기마다 다시 짠다. 남은 돈은 다음 달로 넘긴다. ${closer}`);
      expect(warnings.map((warning) => warning.id), closer).toEqual(['M-META-CLOSE']);
    }
  });

  it('인사말 낱말이 본문 내용으로 쓰이면 마무리로 보지 않는다', () => {
    const text = '예산은 분기마다 다시 짠다. 남은 돈은 다음 달로 넘긴다. 다음 글에서 만나자는 약속을 잡았다. 회의는 목요일이다.';
    expect(metaWarnings(text)).toEqual([]);
  });

  it('사람이 쓴 산문에도 인사말 경고가 없다', () => {
    for (const text of HUMAN_PROSE) expect(metaWarnings(text)).toEqual([]);
  });

  it('프롬프트와 보고서에 무엇을 지울지 지시를 붙인다', () => {
    const result = analyze('오늘은 방법을 알아보겠습니다. 기록한다. 지금까지 알아보았습니다.');
    const prompt = rewritePrompt(result);
    expect(prompt).toContain('글 도입 인사말·예고');
    expect(prompt).toContain('같은 문장을 지우고 첫 내용부터 시작합니다. 원문에 없는 시점·인물은 더하지 않습니다.');
    expect(prompt).not.toContain('인사말 문장을 지우고 첫 내용부터 바로 시작합니다.');
    expect(prompt).toContain('글 마무리 인사·댓글 부탁');
    expect(new MarkdownReportExport(result).render()).toContain('같은 문장을 지우고 마지막 내용 문장으로 끝냅니다. 원문에 없는 사실은 더하지 않습니다.');
  });
});

describe('답을 유도하는 수사 의문문 경고', () => {
  it('본문이 충분히 길 때 답을 묻는 문장을 세고 처방을 함께 준다', () => {
    const text =
      '디지털 전환은 이제 선택이 아닌 필수입니다. 기업들은 앞다투어 디지털 전환을 추진하고 있으며, 이는 생존을 위한 핵심 과제가 되었습니다. 그렇다면 성공적인 디지털 전환을 위한 방법은 무엇일까요? 먼저 작은 업무부터 자동화합니다.';
    const warnings = metaWarnings(text).filter((warning) => warning.id === 'M-META-QUESTION');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
    expect(warnings[0].message).toContain('답을 바로 서술합니다');
  });

  it('한 문장짜리 짧은 글에서는 묻지 않는다', () => {
    expect(metaWarnings('이 일을 어떻게 하면 좋을까요?')).toEqual([]);
  });

  it('사람이 쓴 산문·블로그 표본에는 이 경고가 없다', () => {
    const texts = [...HUMAN_PROSE, ...HUMAN_BLOG_PROSE];
    expect(texts.flatMap((text) => metaWarnings(text)).filter((warning) => warning.id === 'M-META-QUESTION')).toEqual([]);
  });

  it('어떻게 하면 될까·어떤 방법이 있을까 꼴도 함께 짚는다', () => {
    const text =
      '회의 시간을 줄이는 일은 생각보다 어렵습니다. 팀마다 사정이 다르기 때문입니다. 그렇다면 회의 시간을 줄이려면 어떻게 해야 할까요? 안건을 세 줄로 미리 적는 것부터 시작합니다.';
    const warnings = metaWarnings(text).filter((warning) => warning.id === 'M-META-QUESTION');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
  });

  it('고정 표본의 AI 글 여섯 편은 모두 짚고 사람 글 네 편은 짚지 않는다', () => {
    for (const text of AI_TEASER_PROSE) {
      expect(metaWarnings(text).some((warning) => warning.id === 'M-META-QUESTION'), text).toBe(true);
    }
    expect(HUMAN_QUESTION_PROSE.flatMap((text) => metaWarnings(text)).filter((warning) => warning.id === 'M-META-QUESTION')).toEqual([]);
  });

  it('보고서·논문·메일에서는 답을 묻는 물음을 짚지 않는다', () => {
    for (const genre of ['보고서', '논문', '메일'] as const) {
      const warnings = analyze(AI_TEASER_PROSE[0], genre).warnings.filter((warning) => warning.id === 'M-META-QUESTION');
      expect(warnings, genre).toEqual([]);
    }
  });

  it('글을 맺는 물음은 답을 유도하는 물음으로 보지 않는다', () => {
    const text = '팀마다 사정이 다릅니다. 회의 시간을 줄이는 일은 어렵습니다. 안건을 세 줄로 적는 것부터 시작합니다. 그렇다면 우리 팀의 방법은 무엇일까요?';
    expect(metaWarnings(text).filter((warning) => warning.id === 'M-META-QUESTION')).toEqual([]);
  });

  it('전략을 묻지 않는 일상적인 물음은 짚지 않는다', () => {
    const text = '요즘 아이는 간식을 잘 먹지 않는다. 저녁에 무엇을 먹을까요? 냉장고에 두부와 달걀이 있다. 아이는 달걀찜을 좋아한다.';
    expect(metaWarnings(text).filter((warning) => warning.id === 'M-META-QUESTION')).toEqual([]);
  });
});
