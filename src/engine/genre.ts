import type { Genre, Rule, Severity } from './types';

export interface PrescriptionSelector {
  pick(map: Partial<Record<Genre, string>> | undefined): string;
}

export interface ExclusionPolicy {
  skips(rule: Rule): boolean;
}

export interface Thresholds {
  patternMinCount: Record<string, number>;
  patternFirstHitSkip: Record<string, number>;
  patternSeverityStepDown: Record<string, number>;
  patternSeverityStepDownWhenAtMost: Record<string, { atMost: number; steps: number }>;
  patternSeverityCap: Record<string, Severity>;
  commaSentenceRatio: number;
  connectiveCommaRatio: number;
  sameEndingRun: number;
  lengthUniformityCv: number;
  repeatedWordSentences: number;
  openerSentenceRatio: number;
}

export interface GenreKit {
  readonly genre: Genre;
  createPrescriptionSelector(): PrescriptionSelector;
  createExclusionPolicy(): ExclusionPolicy;
  createThresholds(): Thresholds;
}

const BASE_THRESHOLDS: Thresholds = {
  patternMinCount: {},
  patternFirstHitSkip: {},
  patternSeverityStepDown: {},
  patternSeverityStepDownWhenAtMost: {},
  patternSeverityCap: {},
  commaSentenceRatio: 0.65,
  connectiveCommaRatio: 0.2,
  sameEndingRun: 4,
  lengthUniformityCv: 0.2,
  repeatedWordSentences: 3,
  openerSentenceRatio: 0.5,
};

class KeyedSelector implements PrescriptionSelector {
  constructor(private readonly key: Genre) {}
  pick(map: Partial<Record<Genre, string>> | undefined): string {
    return map?.[this.key] ?? map?.['일반'] ?? '';
  }
}

class SkipListPolicy implements ExclusionPolicy {
  constructor(
    private readonly genre: Genre,
    private readonly extraSkips: string[],
  ) {}
  skips(rule: Rule): boolean {
    return rule.skipGenres.includes(this.genre) || this.extraSkips.includes(rule.id);
  }
}

export class ReportKit implements GenreKit {
  readonly genre = '보고서' as const;
  createPrescriptionSelector() {
    return new KeyedSelector('보고서');
  }
  createExclusionPolicy() {
    return new SkipListPolicy('보고서', []);
  }
  createThresholds(): Thresholds {
    return { ...BASE_THRESHOLDS, patternMinCount: { 'D-2': 2, 'A-26': 2 }, patternSeverityStepDownWhenAtMost: { 'C-11': { atMost: 4, steps: 1 } }, sameEndingRun: 7 };
  }
}

const PAPER_CONVENTIONAL_SKIPS = ['A-9'];

export class PaperKit implements GenreKit {
  readonly genre = '논문' as const;
  createPrescriptionSelector() {
    return new KeyedSelector('논문');
  }
  createExclusionPolicy() {
    return new SkipListPolicy('논문', PAPER_CONVENTIONAL_SKIPS);
  }
  createThresholds(): Thresholds {
    return {
      ...BASE_THRESHOLDS,
      patternMinCount: { 'A-3': 4, 'I-3': 4, 'D-1': 2, 'E-4': 3 },
      patternSeverityStepDown: { 'C-11': 2 },
      sameEndingRun: 8,
    };
  }
}

const GENERAL_CONVENTIONAL_SKIPS = ['A-10'];

export class GeneralKit implements GenreKit {
  readonly genre = '일반' as const;
  createPrescriptionSelector() {
    return new KeyedSelector('일반');
  }
  createExclusionPolicy() {
    return new SkipListPolicy('일반', GENERAL_CONVENTIONAL_SKIPS);
  }
  createThresholds(): Thresholds {
    return { ...BASE_THRESHOLDS, patternMinCount: { 'E-3': 3, 'E-4': 3, 'A-26': 2, 'E-9': 2, 'E-10': 3 }, patternSeverityCap: { 'C-11': 'S2' } };
  }
}

const MAIL_CONVENTIONAL_SKIPS = ['J-1'];

export class MailKit implements GenreKit {
  readonly genre = '메일' as const;
  createPrescriptionSelector() {
    return new KeyedSelector('메일');
  }
  createExclusionPolicy() {
    return new SkipListPolicy('메일', MAIL_CONVENTIONAL_SKIPS);
  }
  createThresholds(): Thresholds {
    return { ...BASE_THRESHOLDS, patternMinCount: { 'A-26': 2, 'F-5': 5 }, patternFirstHitSkip: { 'C-11': 1 }, patternSeverityCap: { 'C-11': 'S2' }, commaSentenceRatio: 0.7, sameEndingRun: 6 };
  }
}

const KITS: Record<Genre, GenreKit> = {
  보고서: new ReportKit(),
  논문: new PaperKit(),
  일반: new GeneralKit(),
  메일: new MailKit(),
};

export function genreKit(genre: Genre): GenreKit {
  return KITS[genre];
}

const MAIL_CLOSING = /(?:부탁드립니다|감사합니다|감사드립니다|감사하겠습니다|고맙습니다|확인 부탁|회신 부탁|답변 부탁|주시기 바랍니다|주시길 바랍니다|주셔서 감사합니다|주셔서 고맙습니다)[.?!]?\s*$/;

export function hasMailShape(text: string): boolean {
  return MAIL_CLOSING.test(text.trim());
}

export function sameEndingRunFor(thresholds: Thresholds, text: string): number {
  return hasMailShape(text) ? Math.max(thresholds.sameEndingRun, 6) : thresholds.sameEndingRun;
}
