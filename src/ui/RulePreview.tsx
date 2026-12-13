import { exampleMatches, exampleVerdicts, previewRule } from '../rules/rulePreview';
import { useAnalysisState } from '../state/useAnalysisStore';

const GOOD_LABEL = {
  empty: '아직 적지 않았습니다.',
  invalid: '정규식을 먼저 고쳐 주세요.',
  matches: '이 규칙에 걸립니다.',
  clean: '걸리지 않습니다. 이대로는 저장할 수 없습니다.',
} as const;

const BAD_LABEL = {
  empty: '아직 적지 않았습니다.',
  invalid: '정규식을 먼저 고쳐 주세요.',
  matches: '이 규칙에 걸립니다. 걸리지 않아야 합니다.',
  clean: '걸리지 않습니다.',
} as const;

function VerdictLine({ label, children, good, detail }: { label: string; children: string; good: boolean; detail?: string }) {
  return (
    <li className={good ? 'muted' : 'warn'}>
      {label}: {children}
      {detail !== undefined && <strong> {detail}</strong>}
    </li>
  );
}

function matchDetail(count: number, texts: readonly string[]): string | undefined {
  if (count === 0) return undefined;
  return `걸린 글자 ${count}곳: ${texts.join(' · ')}`;
}

export function RulePreview({ pattern, goodExample, badExample }: { pattern: string; goodExample: string; badExample: string }) {
  const { text } = useAnalysisState();
  const preview = previewRule(pattern, text);
  const verdicts = exampleVerdicts(pattern, goodExample, badExample);
  const goodMatches = exampleMatches(pattern, goodExample);
  const badMatches = exampleMatches(pattern, badExample);
  return (
    <div className="rule-preview">
      <h4>지금 글에서 미리 보기</h4>
      {preview.status === 'idle' && <p className="muted">정규식을 적으면 지금 글에서 걸리는 곳을 바로 보여 줍니다.</p>}
      {preview.status === 'invalid' && (
        <p role="alert" className="warn">
          {preview.message}
        </p>
      )}
      {preview.status === 'ready' &&
        (text.trim() === '' ? (
          <p className="muted">검사 화면에 글을 넣으면 이 규칙이 몇 곳에서 걸리는지 여기서 바로 보여 줍니다.</p>
        ) : preview.total === 0 ? (
          <p role="status" className="muted">
            지금 글에서는 걸리는 곳이 없습니다. 정규식을 조금 넓히거나 예문을 다시 확인해 보세요.
          </p>
        ) : (
          <>
            <p role="status">
              지금 글에서 <strong>{preview.total.toLocaleString('en-US')}곳</strong> 걸립니다.
            </p>
            <ul className="rx">
              {preview.hits.map((hit) => (
                <li key={hit.index}>
                  <code>{hit.excerpt}</code>
                </li>
              ))}
            </ul>
            {preview.capped && <p className="muted">앞의 {preview.total.toLocaleString('en-US')}곳까지만 세었습니다.</p>}
          </>
        ))}
      <ul>
        <VerdictLine label="정답 예문" good={verdicts.good === 'matches'} detail={matchDetail(goodMatches.count, goodMatches.texts)}>
          {GOOD_LABEL[verdicts.good]}
        </VerdictLine>
        <VerdictLine label="오답 예문" good={verdicts.bad === 'clean'} detail={matchDetail(badMatches.count, badMatches.texts)}>
          {BAD_LABEL[verdicts.bad]}
        </VerdictLine>
      </ul>
    </div>
  );
}
