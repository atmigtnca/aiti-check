import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';

const INVITATION_SAMPLES: readonly string[] = [
  '혹시 이런 고민 해보신 적 있으신가요? 오늘은 그 고민의 해법을 알려드립니다. 작은 습관 하나로 달라질 수 있습니다. 지금부터 함께 살펴보겠습니다.',
  '당신도 같은 고민을 하고 계신가요? 사실 방법은 간단합니다. 먼저 현재 상태를 점검해야 합니다. 그리고 꾸준히 실천하면 됩니다.',
  '혹시 아침마다 피곤함을 느끼시나요? 그럴 때는 수면 습관을 먼저 점검해 보세요. 규칙적인 생활이 도움이 됩니다. 오늘부터 시작해 보시기 바랍니다.',
  '여러분도 운동을 시작하기가 어렵다고 느끼시나요? 사실 시작은 작은 것부터 하면 됩니다. 가벼운 산책부터 매일 해 보세요. 어느새 습관이 됩니다.',
];

const GENUINE_QUESTION_SAMPLES: readonly string[] = [
  '혹시 환불을 원하시나요? 고객센터에 문의하시면 절차를 안내해 드립니다. 영수증을 함께 보내 주시면 확인이 빠릅니다. 영업일 기준 이틀 안에 답변드립니다.',
  '당신은 몇 시에 일어나시나요? 저는 보통 여섯 시에 일어납니다. 기상 후 물 한 잔을 마시고 스트레칭을 합니다. 아침 공기가 상쾌합니다.',
  '혹시 자료를 받으셨나요? 첨부 파일에서 표를 확인해 주세요. 회의 전에 읽어 주시면 감사하겠습니다. 추가 질문은 메일로 보내 주세요.',
];

describe('초대 질문', () => {
  it('혹시 고민 해보신 적 있으신가요를 수사 의문문으로 짚는다', () => {
    const warnings = analyze(INVITATION_SAMPLES[0], '일반').warnings.filter((warning) => warning.id === 'M-META-QUESTION');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].value).toBe(1);
    expect(warnings[0].message).toContain('걸린 문장: 1번째');
  });

  it('당신도 같은 고민을 하고 계신가요를 수사 의문문으로 짚는다', () => {
    const warnings = analyze(INVITATION_SAMPLES[1], '일반').warnings.filter((warning) => warning.id === 'M-META-QUESTION');
    expect(warnings).toHaveLength(1);
    expect(warnings[0].message).toContain('걸린 문장: 1번째');
  });

  it('혹시 피곤함을 느끼시나요와 여러분도 어렵다고 느끼시나요를 함께 짚는다', () => {
    for (const text of [INVITATION_SAMPLES[2], INVITATION_SAMPLES[3]]) {
      const warnings = analyze(text, '일반').warnings.filter((warning) => warning.id === 'M-META-QUESTION');
      expect(warnings, text).toHaveLength(1);
    }
  });

  it('실제 정보를 묻는 질문은 수사 의문문으로 세지 않는다', () => {
    for (const text of GENUINE_QUESTION_SAMPLES) {
      const warnings = analyze(text, '일반').warnings.filter((warning) => warning.id === 'M-META-QUESTION');
      expect(warnings, text).toHaveLength(0);
    }
  });

  it('메일 장르에서는 초대 질문을 세지 않는다', () => {
    const warnings = analyze(INVITATION_SAMPLES[0], '메일').warnings.filter((warning) => warning.id === 'M-META-QUESTION');
    expect(warnings).toHaveLength(0);
  });

  it('질문 꼴이 아닌 혹시 문장은 세지 않는다', () => {
    const text = '혹시 고민이 있으면 언제든 말씀해 주세요. 함께 방법을 찾아보겠습니다. 작은 변화부터 시작하면 됩니다. 결과는 분명 달라질 것입니다.';
    const warnings = analyze(text, '일반').warnings.filter((warning) => warning.id === 'M-META-QUESTION');
    expect(warnings).toHaveLength(0);
  });
});
