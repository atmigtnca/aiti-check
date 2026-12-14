import { describe, expect, it } from 'vitest';
import { analyze } from '../src/engine/pipeline';
import {
  HUMAN_BLOG_PROSE,
  HUMAN_MAIL_PROSE,
  HUMAN_PARAGRAPH_PROSE,
  HUMAN_PROSE,
  HUMAN_REPORTED_PROSE,
} from './qualityCorpus';
import { LATEST_HUMAN_PROSE } from './latestAiProse';
import { REALISTIC_HUMAN_PROSE } from './realisticCorpus';
import { POLITE_HUMAN_PROSE } from './politeCorpus';

const hitsA37 = (text: string): boolean => analyze(text).spans.some((span) => span.ruleId === 'A-37');

const AI_LEAP = [
  '이번 협약은 지역 경제가 한 단계 도약할 수 있는 계기가 될 것입니다.',
  '이 사업은 기업이 한 단계 도약할 수 있는 중요한 기회가 될 것이다.',
  '새 시스템은 우리 부서가 도약할 수 있는 계기가 될 것입니다.',
];
const AI_STEP = [
  '이제는 한 걸음 더 나아가야 할 때입니다.',
  '지금이야말로 한 걸음 더 나아가야 할 순간입니다.',
  '우리 모두 한 걸음을 더 나아가야 합니다.',
];
const AI_ERA = [
  '인공지능 시대가 본격적으로 열리고 있습니다.',
  '새로운 시대가 열립니다.',
  '데이터 시대가 열릴 것입니다.',
  '이제 새로운 시대가 열리고 있습니다.',
  '우리 세대가 시대를 열어 가고 있습니다.',
];
const HUMAN_CONTROLS = [
  '생산량이 지난해보다 한 단계 올랐다고 통계청이 발표했다.',
  '회사는 지난해 해외 시장에서 한 단계 성장했다.',
  '이 협약은 지역 경제가 도약할 수 있는 계기가 됐다.',
  '그는 한 걸음 더 나아가 문을 열었다.',
  '동굴 입구에 한 걸음 더 나아갔다가 뒷걸음질 쳤다.',
  '이번 협상에서 한 걸음 더 나아간 것으로 알려졌다.',
  '1990년대는 정보화 시대가 열린 시기였다.',
  '그때는 문호 개방의 시대가 열려 있었다.',
];

describe('도약·전진·시대 열림 구호를 A-37로 짚는다', () => {
  it('"도약할 수 있는 계기·기회" 예고는 A-37로 짚는다', () => {
    for (const text of AI_LEAP) expect(hitsA37(text), text).toBe(true);
  });

  it('"한 걸음 더 나아가야" 압박은 A-37로 짚는다', () => {
    for (const text of AI_STEP) expect(hitsA37(text), text).toBe(true);
  });

  it('"시대가 열리고 있습니다" 선언은 A-37로 짚는다', () => {
    for (const text of AI_ERA) expect(hitsA37(text), text).toBe(true);
  });

  it('낮아진 표본은 모두 걸린다', () => {
    const all = [...AI_LEAP, ...AI_STEP, ...AI_ERA];
    expect(all.filter((text) => hitsA37(text))).toHaveLength(11);
  });

  it('과거 사실로 적은 문장은 A-37로 짚지 않는다', () => {
    for (const text of HUMAN_CONTROLS) expect(hitsA37(text), text).toBe(false);
  });

  it('구호가 든 문단은 문장 사이에서도 걸린다', () => {
    const text = '재고를 줄이는 방안을 마련했습니다. 이번 협약은 지역 경제가 한 단계 도약할 수 있는 계기가 될 것입니다. 일정은 다음 달에 확정됩니다.';
    expect(hitsA37(text)).toBe(true);
  });

  it('기존 사람 글 표본에서 A-37이 새로 걸리지 않는다', () => {
    const humans = [
      ...HUMAN_PROSE,
      ...HUMAN_BLOG_PROSE,
      ...HUMAN_MAIL_PROSE,
      ...HUMAN_PARAGRAPH_PROSE,
      ...HUMAN_REPORTED_PROSE,
      ...LATEST_HUMAN_PROSE,
      ...REALISTIC_HUMAN_PROSE,
      ...POLITE_HUMAN_PROSE,
    ];
    for (const text of humans) expect(hitsA37(text), text).toBe(false);
  });
});
