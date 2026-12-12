import type { Genre, Rule } from './types';

/** 장르별 처방 선택기: 장르 키가 없으면 "일반". */
export interface PrescriptionSelector {
  pick(map: Partial<Record<Genre, string>> | undefined): string;
}

/** 장르별 제외 규칙. */
export interface ExclusionPolicy {
  skips(rule: Rule): boolean;
}

/** 패턴 횟수 조건·지표 경고 임계값. */
export interface Thresholds {
  /** 패턴 id → 최소 횟수(기본값을 덮어씀). */
  patternMinCount: Record<string, number>;
  commaSentenceRatio: number;
  connectiveCommaRatio: number;
  sameEndingRun: number;
  lengthUniformityCv: number;
}

/** Abstract Factory: 장르 키트가 처방 선택기·제외 규칙·임계값을 한 묶음으로 만든다. */
export interface GenreKit {
  readonly genre: Genre;
  createPrescriptionSelector(): PrescriptionSelector;
  createExclusionPolicy(): ExclusionPolicy;
  createThresholds(): Thresholds;
}

const BASE_THRESHOLDS: Thresholds = {
  patternMinCount: {},
  commaSentenceRatio: 0.5,
  connectiveCommaRatio: 0.2,
  sameEndingRun: 4,
  lengthUniformityCv: 0.2,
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
    return { ...BASE_THRESHOLDS, sameEndingRun: 5 };
  }
}

export class PaperKit implements GenreKit {
  readonly genre = '논문' as const;
  createPrescriptionSelector() {
    return new KeyedSelector('논문');
  }
  /** 논문은 행위자를 숨기는 피동이 관례인 경우가 많아 A-9를 건너뛴다. */
  createExclusionPolicy() {
    return new SkipListPolicy('논문', ['A-9']);
  }
  createThresholds(): Thresholds {
    return { ...BASE_THRESHOLDS, patternMinCount: { 'A-3': 4, 'I-3': 4 }, sameEndingRun: 6 };
  }
}

export class GeneralKit implements GenreKit {
  readonly genre = '일반' as const;
  createPrescriptionSelector() {
    return new KeyedSelector('일반');
  }
  createExclusionPolicy() {
    return new SkipListPolicy('일반', []);
  }
  createThresholds(): Thresholds {
    return { ...BASE_THRESHOLDS };
  }
}

export class MailKit implements GenreKit {
  readonly genre = '메일' as const;
  /** lexicon에 메일 키가 없으므로 "일반" 처방으로 떨어진다. */
  createPrescriptionSelector() {
    return new KeyedSelector('메일');
  }
  /** 메일 본문의 강조 볼드는 관례라 J-1을 건너뛴다. */
  createExclusionPolicy() {
    return new SkipListPolicy('메일', ['J-1']);
  }
  createThresholds(): Thresholds {
    return { ...BASE_THRESHOLDS, commaSentenceRatio: 0.6 };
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
