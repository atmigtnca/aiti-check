import { useEffect, useState } from 'react';
import { APP_VERSION, isNewerVersion, parseVersionPayload, VERSION_ENDPOINT } from '../version';

export const VERSION_CHECK_INTERVAL_MS = 60_000;

export async function readDeployedVersion(fetcher: typeof fetch): Promise<string | null> {
  const response = await fetcher(VERSION_ENDPOINT, { cache: 'no-store' });
  if (!response.ok) return null;
  try {
    return parseVersionPayload(await response.json());
  } catch {
    return null;
  }
}

export function NewVersionNotice() {
  const [deployed, setDeployed] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const check = () => {
      readDeployedVersion((input, init) => fetch(input, { ...init, signal: controller.signal }))
        .then((version) => {
          if (version && isNewerVersion(version, APP_VERSION)) setDeployed(version);
        })
        .catch(() => undefined);
    };
    check();
    const timer = window.setInterval(check, VERSION_CHECK_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!deployed) return null;
  return (
    <section className="panel new-version" role="status" aria-live="polite" data-testid="new-version">
      <p>새 버전({deployed})이 배포되었습니다. 지금 쓰는 화면은 v{APP_VERSION}입니다. 새로고침하면 바뀐 규칙과 화면을 씁니다.</p>
      <button type="button" className="btn btn--secondary" onClick={() => window.location.reload()}>
        새로고침
      </button>
    </section>
  );
}
