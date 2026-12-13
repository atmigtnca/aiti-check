import { DownloadIcon } from './icons';
import type { AnalysisResult } from '../engine/pipeline';
import { MarkdownReportExport, type ReportMeta } from '../prompt/exportTemplate';
import { dayStamp, downloadText } from './download';
import { useToast } from './toast';

export function ReportDownload({
  result,
  meta = null,
  ignored = new Set<string>(),
}: {
  result: AnalysisResult;
  meta?: ReportMeta | null;
  ignored?: ReadonlySet<string>;
}) {
  const { notify } = useToast();

  function save(): void {
    try {
      downloadText(`ai-ti-report-${dayStamp()}.md`, new MarkdownReportExport(result, meta, ignored).render(), 'text/markdown;charset=utf-8');
      notify('보고서를 내려받았습니다.');
    } catch {
      notify('보고서를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.', 'warn');
    }
  }

  return (
    <button type="button" className="btn btn--secondary btn--sm" onClick={save}>
      <DownloadIcon size={15} />
      보고서 내려받기
    </button>
  );
}
