import { useState } from 'react';
import type { AnalysisResult } from '../engine/pipeline';
import { MarkdownReportExport, type ReportMeta } from '../prompt/exportTemplate';
import { dayStamp, downloadText } from './download';

export function ReportDownload({
  result,
  meta = null,
  ignored = new Set<string>(),
}: {
  result: AnalysisResult;
  meta?: ReportMeta | null;
  ignored?: ReadonlySet<string>;
}) {
  const [status, setStatus] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);

  function save(): void {
    try {
      downloadText(`ai-ti-report-${dayStamp()}.md`, new MarkdownReportExport(result, meta, ignored).render(), 'text/markdown;charset=utf-8');
      setStatus({ tone: 'good', text: '보고서를 내려받았습니다.' });
    } catch {
      setStatus({ tone: 'warn', text: '보고서를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.' });
    }
  }

  return (
    <div className="report">
      <button type="button" onClick={save}>
        보고서 내려받기
      </button>
      {status && (
        <p role={status.tone === 'warn' ? 'alert' : 'status'} className={status.tone}>
          {status.text}
        </p>
      )}
    </div>
  );
}
