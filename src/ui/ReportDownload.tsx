import { useState } from 'react';
import type { AnalysisResult } from '../engine/pipeline';
import { MarkdownReportExport, type ReportMeta } from '../prompt/exportTemplate';

export function ReportDownload({ result, meta = null }: { result: AnalysisResult; meta?: ReportMeta | null }) {
  const [status, setStatus] = useState<{ tone: 'good' | 'warn'; text: string } | null>(null);

  function save(): void {
    try {
      const now = new Date();
      const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const blob = new Blob([new MarkdownReportExport(result, meta).render()], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ai-ti-report-${stamp}.md`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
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
