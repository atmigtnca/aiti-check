import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUILD_ATTRIBUTIONS, DATA_ATTRIBUTIONS, RUNTIME_ATTRIBUTIONS } from '../src/content/attribution';
import { TRUST_DOCUMENTS, TRUST_LINKS } from '../src/content/trust';

const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

describe('오픈소스 표기', () => {
  it('함께 내려가는 의존성마다 이름·라이선스·원문 주소가 있다', () => {
    for (const name of Object.keys(manifest.dependencies)) {
      const entry = RUNTIME_ATTRIBUTIONS.find((candidate) => candidate.packageName === name);
      expect(entry, name).toBeDefined();
      expect(entry?.license).not.toBe('');
      expect(entry?.url).toMatch(/^https:\/\//);
    }
  });

  it('빌드 도구도 빠짐없이 적는다', () => {
    const packaged = BUILD_ATTRIBUTIONS.map((entry) => entry.packageName);
    for (const name of ['vite', 'vitest', 'typescript', '@playwright/test']) {
      expect(packaged).toContain(name);
    }
  });

  it('규칙 원본의 라이선스 전문이 저장소에 있다', () => {
    const data = DATA_ATTRIBUTIONS.find((entry) => entry.url === 'https://github.com/epoko77-ai/im-not-ai');
    expect(data?.license).toBe('MIT');
    expect(readFileSync('third_party/im-not-ai/LICENSE', 'utf8')).toContain('MIT License');
  });
});

describe('신뢰 문서', () => {
  it('바닥글 링크마다 문서가 있고 제목이 링크 이름과 같다', () => {
    for (const link of TRUST_LINKS) {
      const document = TRUST_DOCUMENTS[link.slug];
      expect(document.slug).toBe(link.slug);
      expect(document.title).toBe(link.label);
      expect(document.sections.length).toBeGreaterThanOrEqual(3);
      expect(document.lead.length).toBeGreaterThan(30);
    }
  });

  it('점수 해석이 확률이 아니라는 점과 등급 경계를 적는다', () => {
    const about = TRUST_DOCUMENTS.about.sections
      .flatMap((section) => [section.heading, ...section.paragraphs, ...(section.items ?? [])])
      .join('\n');
    expect(about).toContain('확률');
    expect(about).toContain('1점 미만이면 낮음');
    expect(about).toContain('3점 이상이면 높음');
  });

  it('개인정보 문서가 계정 삭제와 서버 전송 시점을 밝힌다', () => {
    const privacy = TRUST_DOCUMENTS.privacy.sections
      .flatMap((section) => [section.heading, ...section.paragraphs])
      .join('\n');
    expect(privacy).toContain('계정 삭제를 하면');
    expect(privacy).toContain('저장을 누르기 전까지 서버로 전송되지 않습니다');
  });
});
