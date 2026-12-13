export interface Attribution {
  readonly name: string;
  readonly license: string;
  readonly url: string;
}

export interface PackagedAttribution extends Attribution {
  readonly packageName: string;
}

export const DATA_ATTRIBUTIONS: readonly Attribution[] = [
  {
    name: 'im-not-ai의 AI 티 분류와 어휘',
    license: 'MIT',
    url: 'https://github.com/epoko77-ai/im-not-ai',
  },
];

export const RUNTIME_ATTRIBUTIONS: readonly PackagedAttribution[] = [
  { name: 'React', packageName: 'react', license: 'MIT', url: 'https://github.com/facebook/react/blob/main/LICENSE' },
  { name: 'React DOM', packageName: 'react-dom', license: 'MIT', url: 'https://github.com/facebook/react/blob/main/LICENSE' },
  { name: 'React Router', packageName: 'react-router-dom', license: 'MIT', url: 'https://github.com/remix-run/react-router/blob/main/LICENSE.md' },
  { name: 'Firebase JavaScript SDK', packageName: 'firebase', license: 'Apache-2.0', url: 'https://github.com/firebase/firebase-js-sdk/blob/master/LICENSE' },
];

export const FONT_ATTRIBUTIONS: readonly Attribution[] = [
  { name: '나눔스퀘어라운드', license: 'SIL OFL 1.1', url: 'http://hangeul.naver.com/' },
  { name: '나눔명조', license: 'SIL OFL 1.1', url: 'http://hangeul.naver.com/' },
];

export const BUILD_ATTRIBUTIONS: readonly PackagedAttribution[] = [
  { name: 'Vite', packageName: 'vite', license: 'MIT', url: 'https://github.com/vitejs/vite/blob/main/LICENSE' },
  { name: 'Vitest', packageName: 'vitest', license: 'MIT', url: 'https://github.com/vitest-dev/vitest/blob/main/LICENSE' },
  { name: 'TypeScript', packageName: 'typescript', license: 'Apache-2.0', url: 'https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt' },
  { name: 'Playwright', packageName: '@playwright/test', license: 'Apache-2.0', url: 'https://github.com/microsoft/playwright/blob/main/LICENSE' },
  { name: 'Firebase CLI', packageName: 'firebase-tools', license: 'MIT', url: 'https://github.com/firebase/firebase-tools/blob/master/LICENSE' },
];
