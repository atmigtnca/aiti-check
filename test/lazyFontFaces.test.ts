import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ensureLazyFontFaces } from '../src/ui/fontFaces';

const root = resolve(__dirname, '..');

type FakeLink = { rel: string; href: string };

function fakeDocument(): { doc: Document; links: FakeLink[] } {
  const links: FakeLink[] = [];
  const doc = {
    head: {
      appendChild(link: FakeLink) {
        links.push(link);
      },
    },
    createElement: (): FakeLink => ({ rel: '', href: '' }),
    querySelector: (selector: string) =>
      links.find((link) => selector.includes(`rel="${link.rel}"`) && selector.includes(`href="${link.href}"`)) ?? null,
  };
  return { doc: doc as unknown as Document, links };
}

describe('늦게 불러오는 글꼴 명세', () => {
  it('첫 문서에 인라인 이벤트 처리기 속성이 없다', () => {
    const html = readFileSync(resolve(root, 'index.html'), 'utf8');
    expect(html).not.toMatch(/ on[a-z]+=/);
  });

  it('빈 head에 스타일시트 링크를 하나 붙이고 두 번 불러도 하나만 남는다', () => {
    const { doc, links } = fakeDocument();
    ensureLazyFontFaces(doc);
    expect(links).toHaveLength(1);
    expect(links[0]).toEqual({ rel: 'stylesheet', href: '/font-faces-lazy.css' });
    ensureLazyFontFaces(doc);
    expect(links).toHaveLength(1);
  });
});
