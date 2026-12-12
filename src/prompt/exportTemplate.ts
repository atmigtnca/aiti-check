import type { AnalysisResult } from '../engine/pipeline';
import { repeatedRules } from '../engine/ruleFrequency';
import type { RewritePrompt, Target } from './promptBuilder';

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

const INTENSITY_LINE = {
  가볍게: '표시한 표현만 최소한으로 바꿉니다.',
  보통: '표시한 표현을 고치고, 그 문장 안에서 어색해진 곳은 함께 다듬습니다.',
} as const;

type PromptItem = RewritePrompt['items'][number];

export interface ReportMeta {
  title: string;
  memo: string;
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

export class PromptExport extends ExportTemplate<RewritePrompt, PromptItem> {
  protected header(): string {
    const p = this.data;
    const frame = TARGET_FRAMES[p.target];
    return [
      frame.head,
      `장르: ${p.genre} / 강도: ${p.intensity}. ${INTENSITY_LINE[p.intensity]}`,
      '[지킬 것]',
      ...p.preserveRules.map((r) => `- ${r}`),
      '[고칠 곳]',
    ].join('\n');
  }
  protected items(): PromptItem[] {
    return this.data.items;
  }
  protected item(item: PromptItem, index: number): string {
    return `${index + 1}. 문장 ${item.sentence} — "${item.expression}" (${item.ruleName}): ${item.prescription}`;
  }
  protected empty(): string {
    return '- 표시된 곳이 없습니다. 글을 그대로 돌려주세요.';
  }
  protected footer(): string {
    const frame = TARGET_FRAMES[this.data.target];
    return [
      '[출력 전 확인]',
      '- 위 목록의 항목을 모두 반영했는가',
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
  constructor(
    data: AnalysisResult,
    private readonly meta: ReportMeta | null = null,
  ) {
    super(data);
  }

  protected header(): string {
    const r = this.data;
    const lines = ['# AI 티 검사 결과', ''];
    if (this.meta) {
      lines.push(`- 기록: ${oneLine(this.meta.title)}`);
      if (oneLine(this.meta.memo) !== '') lines.push(`- 메모: ${oneLine(this.meta.memo)}`);
    }
    lines.push(`- 장르: ${r.genre}`, `- 점수: 100자당 ${r.score.per100} (${r.score.grade})`, `- 걸린 곳: ${r.spans.length}개`);
    lines.push('', '| 문장 | 표현 | 규칙 | 처방 |', '| --- | --- | --- | --- |');
    return lines.join('\n');
  }
  protected items(): AnalysisResult['spans'] {
    return this.data.spans;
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
    if (this.data.warnings.length) {
      sections.push(['## 문서 경고', ...this.data.warnings.map((w) => `- ${w.name}: ${w.message}`)].join('\n'));
    }
    const repeated = repeatedRules(this.data.spans);
    if (repeated.length) {
      sections.push(['## 반복된 규칙', ...repeated.map((rule) => `- ${rule.ruleId} ${rule.name}: ${rule.count}회`)].join('\n'));
    }
    return sections.join('\n\n');
  }
}
