import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '..');
const hashedFontName = /^Pretendard-(Regular|SemiBold|Bold)\.subset\.\d+\.([0-9a-f]{10})\.woff2$/;

function fontFaceUrls(): string[] {
  const critical = readFileSync(resolve(root, 'src/ui/font-faces.css'), 'utf8');
  const lazy = readFileSync(resolve(root, 'public/font-faces-lazy.css'), 'utf8');
  return Array.from(`${critical}\n${lazy}`.matchAll(/url\('\/fonts\/([^']+\.woff2)'\)/g), (match) => match[1]);
}

function criticalFontFaceUrls(): string[] {
  const css = readFileSync(resolve(root, 'src/ui/font-faces.css'), 'utf8');
  return Array.from(css.matchAll(/url\('\/fonts\/([^']+\.woff2)'\)/g), (match) => match[1]);
}

describe('웹폰트 해시 이름과 캐시', () => {
  it('폰트 조각마다 이름의 해시가 파일 내용과 같다', () => {
    const urls = fontFaceUrls();
    expect(urls.length).toBeGreaterThan(0);
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) {
      const match = hashedFontName.exec(url);
      expect(match, url).not.toBeNull();
      expect(existsSync(resolve(root, 'public/fonts', url)), url).toBe(true);
      expect(createHash('sha256').update(readFileSync(resolve(root, 'public/fonts', url))).digest('hex').slice(0, 10), url).toBe(match?.[2]);
    }
  });

  it('디스크의 모든 웹폰트 파일이 해시 이름을 갖고 화면에서 쓰인다', () => {
    const referenced = new Set(fontFaceUrls());
    const files = readdirSync(resolve(root, 'public/fonts')).filter((name) => name.endsWith('.woff2'));
    expect(files.length).toBe(referenced.size);
    for (const file of files) {
      expect(hashedFontName.test(file), file).toBe(true);
      expect(referenced.has(file), file).toBe(true);
    }
  });

  it('첫 화면 미리 읽는 글꼴도 해시 이름을 쓰고 파일이 있다', () => {
    const html = readFileSync(resolve(root, 'index.html'), 'utf8');
    const preloads = Array.from(html.matchAll(/href="\/fonts\/([^"]+\.woff2)"/g), (match) => match[1]);
    expect(preloads.length).toBeGreaterThan(0);
    for (const preload of preloads) {
      expect(hashedFontName.test(preload), preload).toBe(true);
      expect(fontFaceUrls()).toContain(preload);
    }
  });

  it('첫 화면 글꼴 명세는 미리 읽는 조각만 남고 나머지는 화면을 막지 않게 늦게 불러온다', () => {
    const critical = criticalFontFaceUrls();
    const all = fontFaceUrls();
    expect(critical.length).toBeGreaterThan(0);
    expect(critical.length).toBeLessThan(all.length / 10);
    for (const url of critical) {
      expect(url).toContain('.subset.91.');
    }
    const html = readFileSync(resolve(root, 'index.html'), 'utf8');
    expect(html).toContain('<link rel="preload" href="/font-faces-lazy.css" as="style"');
    expect(html).toContain('<noscript><link rel="stylesheet" href="/font-faces-lazy.css" /></noscript>');
    const appCss = readFileSync(resolve(root, 'src/ui/app.css'), 'utf8');
    expect(appCss).toContain("@import './font-faces.css';");
    expect(appCss).not.toContain('font-faces-lazy');
  });

  it('nginx는 해시 이름 글꼴만 오래 캐시하고 나머지는 그대로 둔다', () => {
    const conf = readFileSync(resolve(root, 'deploy/nginx/aiti.conf'), 'utf8');
    expect(conf).toContain('"~^/fonts/[^/]+\\.[0-9a-f]{10}\\.woff2$" "public, max-age=31536000, immutable";');
    expect(conf).toContain('default "no-cache";');
    expect(conf).toContain('~^/assets/ "public, max-age=31536000, immutable";');
    expect(conf).not.toContain('~^/fonts/ "public, max-age=31536000, immutable";');
  });
});
