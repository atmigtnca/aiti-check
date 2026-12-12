import { describe, expect, it } from 'vitest';
import { TRUST_DOCUMENTS, TRUST_LINKS, type TrustSlug } from '../src/content/trust';
import { neighbourDocuments, sectionAnchor, sectionLinks } from '../src/content/trustNavigation';

const SLUGS = TRUST_LINKS.map((link) => link.slug);

describe('안내 문서 목차', () => {
  it('모든 문서가 절마다 다른 목차 항목과 초점을 받을 자리를 갖는다', () => {
    for (const slug of SLUGS) {
      const document = TRUST_DOCUMENTS[slug];
      const sections = sectionLinks(document);
      expect(sections).toHaveLength(document.sections.length);
      expect(new Set(sections.map((section) => section.id)).size).toBe(sections.length);
      expect(sections.map((section) => section.heading)).toEqual(document.sections.map((section) => section.heading));
      sections.forEach((section, index) => {
        expect(section.id).toBe(sectionAnchor(index));
      });
    }
  });

  it('목차의 자리 이름은 문서마다 겹치지 않는다', () => {
    const ids = SLUGS.flatMap((slug) => sectionLinks(TRUST_DOCUMENTS[slug]).map((section) => `${slug}:${section.id}`));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('문서 순서대로 이전·다음 문서를 정하고 양 끝은 비운다', () => {
    const neighbours = SLUGS.map((slug) => neighbourDocuments(slug));
    expect(neighbours[0].previous).toBeNull();
    expect(neighbours[0].next).toEqual({ slug: 'privacy', label: '개인정보 처리방침' });
    expect(neighbours.at(-1)?.next).toBeNull();
    expect(neighbours.at(-1)?.previous).toEqual({ slug: 'terms', label: '이용 약관' });
    for (let index = 1; index < SLUGS.length; index += 1) {
      expect(neighbours[index].previous).toEqual({ slug: SLUGS[index - 1], label: TRUST_LINKS[index - 1].label });
    }
  });

  it('모르는 문서 이름으로는 이웃을 만들지 않는다', () => {
    const neighbours = neighbourDocuments('unknown' as TrustSlug);
    expect(neighbours).toEqual({ previous: null, next: null });
  });
});
