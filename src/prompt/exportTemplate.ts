import { hiddenSpans, visibleResult } from '../engine/ignored';
import type { AnalysisResult } from '../engine/pipeline';
import { prioritySentences } from '../engine/priority';
import { repeatedRules } from '../engine/ruleFrequency';
import { ruleScoreImpacts } from '../engine/scoreImpact';
import type { DocumentWarning } from '../engine/types';
import { type FixGroup, type RewritePrompt, type Target, fixGroups } from './promptBuilder';
import { protectedFactKindLabels, protectedFactLines } from './protectedFacts';
import { ruleBriefs } from './ruleBrief';

export abstract class ExportTemplate<T, I> {
  constructor(protected readonly data: T) {}

  render(): string {
    const items = this.items();
    const body = items.length ? items.map((item, i) => this.item(item, i)).join('\n') : this.empty();
    return [this.header(), body, this.footer()].filter((part) => part !== '').join('\n\n');
  }

  protected abstract header(): string;
  protected abstract items(): I[];
  protected abstract item(item: I, index: number): string;
  protected abstract footer(): string;
  protected empty(): string {
    return '';
  }
}

interface TargetFrame {
  head: string;
  wrapOriginal(text: string): string;
  tail: string;
}

export const TARGET_FRAMES: Record<Target, TargetFrame> = {
  ChatGPT: {
    head: '당신은 한국어 원고를 다듬는 편집자입니다.',
    wrapOriginal: (t) => `[원문]\n${t}`,
    tail: '설명이나 머리말 없이 고친 글만 출력하세요.',
  },
  Claude: {
    head: '당신은 한국어 원고를 다듬는 편집자입니다. 원문은 <original> 태그 안에 있습니다.',
    wrapOriginal: (t) => `<original>\n${t}\n</original>`,
    tail: '고친 글만 <revised> 태그 안에 출력하세요.',
  },
  Gemini: {
    head: '역할: 한국어 원고 편집자. 아래 지시를 순서대로 따르세요.',
    wrapOriginal: (t) => `[원문]\n${t}`,
    tail: '고친 글만 출력하고 다른 말은 덧붙이지 마세요.',
  },
  기타: {
    head: '한국어 원고를 다듬는 편집자로서 작업하세요.',
    wrapOriginal: (t) => `[원문]\n${t}`,
    tail: '고친 글만 출력하세요.',
  },
};

export const INTENSITY_LINE = {
  가볍게: '표시한 표현만 최소한으로 바꿉니다.',
  보통: '표시한 표현을 고치고, 그 문장 안에서 어색해진 곳은 함께 다듬습니다.',
} as const;

export const WARNING_ACTIONS: Record<string, string> = {
  'M-COMMA': '쉼표로 이어 붙인 문장 가운데 몇 개는 두 문장으로 끊습니다.',
  'M-CONN-COMMA': '연결어미 뒤 쉼표를 지우거나 연결어미를 다른 말로 바꿉니다.',
  'M-SAME-ENDING': '연속된 문장의 끝을 서로 다른 어미로 바꿉니다. 뜻과 말투는 그대로 둡니다.',
  'M-UNIFORM': '문장 길이를 섞습니다. 짧게 끊을 문장과 정보를 붙여 늘릴 문장을 고릅니다.',
  'M-DUTY-ENDING': '문단 순서와 내용은 그대로 둡니다.',
  'M-META-OPEN': '원문에 없는 시점·인물은 더하지 않습니다.',
  'M-SHORT-PARAGRAPHS': '문단 순서와 내용은 그대로 둡니다.',
  'M-META-CLOSE': '원문에 없는 사실은 더하지 않습니다.',
  'M-ABSTRACT-ASSERTION':
    '평가나 일반론으로만 끝나는 문장은 주장 하나로 줄이고, 남은 주장에는 원문에 있는 구체적인 사실을 붙입니다. 원문에 없는 숫자·사례는 더하지 않습니다.',
  'M-MAIL-FORMULA':
    '인사·감사·요청 문장은 한 번만 남기고, 안내하는 문장에는 일정·수치·담당자 같은 구체적인 정보를 붙입니다. 원문에 없는 사실은 더하지 않습니다.',
  'M-OPENER': '접속사를 지울 때 문장의 뜻은 그대로 둡니다.',
  'M-SEQUENCE': '순서 표지는 지우고 내용 문장만 남깁니다. 문장 순서와 내용은 그대로 둡니다.',
  'M-REPEAT-WORD': '수치와 고유명사는 그대로 둡니다.',
  'M-META-QUESTION': '물음이 필요한 곳이면 원문의 답을 그대로 옮깁니다.',
};

const withAction = (warning: DocumentWarning): string => [warning.message, WARNING_ACTIONS[warning.id]].filter(Boolean).join(' ');

export interface ReportMeta {
  title: string;
  memo: string;
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

export class PromptExport extends ExportTemplate<RewritePrompt, FixGroup> {
  protected header(): string {
    const p = this.data;
    const frame = TARGET_FRAMES[p.target];
    const warnings = p.warnings.length
      ? ['[문서 전체]', ...p.warnings.map((w) => `- ${w.name}: ${withAction(w)}`)]
      : [];
    const groups = fixGroups(p.items);
    const briefs = ruleBriefs(p.items);
    const points = p.items.reduce((sum, item) => sum + item.points, 0);
    return [
      frame.head,
      `장르: ${p.genre} / 강도: ${p.intensity}. ${INTENSITY_LINE[p.intensity]}`,
      '[지킬 것]',
      ...p.preserveRules.map((r) => `- ${r}`),
      ...protectedFactLines(p.original),
      ...warnings,
      ...(p.ignoredCount > 0 ? [`무시로 뺀 지적 ${p.ignoredCount}개는 이 프롬프트에서 빠졌습니다. 고치지 않습니다.`] : []),
      p.items.length
        ? [
            `[고칠 곳] 문장 ${groups.length}곳 · 표현 ${p.items.length}개 · 감점 ${points}점. 번호 순서대로 작업합니다.`,
            `[규칙 요약] 감점이 큰 규칙부터 손봅니다. 같은 규칙의 처방은 여기에 한 번만 적습니다.`,
            ...briefs.map((brief) => {
              const score = `${brief.count}곳 ${brief.points}점`;
              return brief.prescriptions.length
                ? `- ${brief.ruleName} ${score}: ${brief.prescriptions.join(' / ')}`
                : `- ${brief.ruleName} ${score}`;
            }),
          ].join('\n')
        : '[고칠 곳] 문장별로 표시된 곳이 없습니다.',
    ].join('\n');
  }
  protected items(): FixGroup[] {
    return fixGroups(this.data.items);
  }
  protected item(group: FixGroup, index: number): string {
    const head = `${index + 1}. 문장 ${group.sentence} — "${group.sentenceText}"`;
    const lines = group.items.map((item) => `   - "${item.expression}" (${item.ruleName})`);
    return [head, ...lines].join('\n');
  }
  protected empty(): string {
    return this.data.warnings.length
      ? '- 위 [문서 전체] 지시만 반영해 고쳐 주세요.'
      : '- 글을 그대로 돌려주세요.';
  }
  protected footer(): string {
    const frame = TARGET_FRAMES[this.data.target];
    const factKinds = protectedFactKindLabels(this.data.original);
    const factCheck = factKinds.length > 0 ? [`- 위에 적은 ${factKinds.join('·')}: 원문 그대로 남겼는가`] : [];
    const hasItems = this.data.items.length > 0;
    return [
      '[출력 전 확인]',
      ...(hasItems ? ['- 위 목록의 항목을 모두 반영했는가'] : []),
      ...(this.data.warnings.length ? [`- [문서 전체]의 지시를 ${hasItems ? '함께 ' : ''}반영했는가`] : []),
      ...factCheck,
      '- 원문에 없는 사실·예시·수치를 더하지 않았는가',
      '- 문장 순서와 말투를 그대로 두었는가',
      '',
      '[출력 형식]',
      frame.tail,
      '',
      frame.wrapOriginal(this.data.original),
    ].join('\n');
  }
}

export class MarkdownReportExport extends ExportTemplate<AnalysisResult, AnalysisResult['spans'][number]> {
  private readonly counted: AnalysisResult;

  constructor(
    data: AnalysisResult,
    private readonly meta: ReportMeta | null = null,
    private readonly ignored: ReadonlySet<string> = new Set(),
  ) {
    super(data);
    this.counted = visibleResult(data, ignored);
  }

  render(): string {
    const items = this.items();
    const body = items.length ? items.map((item) => this.item(item)).join('\n') : this.empty();
    const footer = this.footer();
    return `${this.header()}\n${body}${footer ? `\n\n${footer}` : ''}`;
  }

  protected header(): string {
    const r = this.counted;
    const lines = ['# AI 티 검사 결과', ''];
    if (this.meta) {
      lines.push(`- 기록: ${oneLine(this.meta.title)}`);
      if (oneLine(this.meta.memo) !== '') lines.push(`- 메모: ${oneLine(this.meta.memo)}`);
    }
    lines.push(`- 장르: ${r.genre}`, `- 점수: 100자당 ${r.score.per100} (${r.score.grade})`, `- 걸린 곳: ${r.spans.length}개`);
    const hidden = hiddenSpans(this.data, this.ignored);
    if (hidden.length > 0) {
      lines.push(
        `- 무시한 지적: ${hidden.length}곳 뺌 · 모두 되살리면 걸린 곳 ${this.data.spans.length}개·${this.data.score.per100}점(${this.data.score.grade})`,
      );
    }
    lines.push('', '| 문장 | 표현 | 규칙 | 처방 |', '| --- | --- | --- | --- |');
    return lines.join('\n');
  }
  protected items(): AnalysisResult['spans'] {
    return this.counted.spans;
  }
  protected item(span: AnalysisResult['spans'][number]): string {
    const n = this.data.doc.sentenceAt(span.start)?.index ?? '-';
    const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
    return `| ${n} | ${cell(span.text)} | ${span.ruleId} ${cell(span.name)} | ${cell(span.prescription)} |`;
  }
  protected empty(): string {
    return '| - | - | - | 걸린 곳이 없습니다 |';
  }
  protected footer(): string {
    const sections: string[] = [];
    const priorities = prioritySentences(this.data, this.ignored);
    if (priorities.length) {
      const texts = new Map(this.data.doc.sentences().map((sentence) => [sentence.index, oneLine(sentence.text)]));
      sections.push(
        [
          '## 먼저 고칠 문장',
          ...priorities.map(
            (sentence) => `- ${sentence.number}번 · 가중치 ${sentence.weight} · ${sentence.rules.join(', ')}: "${texts.get(sentence.number) ?? ''}"`,
          ),
        ].join('\n'),
      );
    }
    if (this.data.warnings.length) {
      sections.push(['## 문서 경고', ...this.data.warnings.map((w) => `- ${w.name}: ${withAction(w)}`)].join('\n'));
    }
    const repeated = repeatedRules(this.counted.spans);
    if (repeated.length) {
      sections.push(['## 반복된 규칙', ...repeated.map((rule) => `- ${rule.ruleId} ${rule.name}: ${rule.count}회`)].join('\n'));
    }
    const impacts = ruleScoreImpacts(this.counted);
    if (impacts.length) {
      sections.push(
        [
          '## 규칙별 감점',
          ...impacts.map(
            (impact) =>
              `- ${impact.ruleId} ${oneLine(impact.name)}: ${impact.count}곳 ${impact.points}점 · 모두 고치면 ${impact.after.per100}점(${impact.after.grade})`,
          ),
        ].join('\n'),
      );
    }
    return sections.join('\n\n');
  }
}
