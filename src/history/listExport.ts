import { type CheckSummary, formatDay } from './checkModel';
import { recordStats } from './recordStats';

const oneLine = (text: string): string => text.replace(/\s*(?:\r\n|\r|\n)\s*/g, ' ');

const cell = (text: string): string => oneLine(text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|'));

function summaryLines(records: readonly CheckSummary[]): string[] {
  const stats = recordStats(records);
  if (stats === null) return [];
  const archived = records.filter((record) => record.archived).length;
  return [
    `- 평균 ${stats.averageScore}점 · 가장 높은 ${stats.bestScore}점 · 가장 낮은 ${stats.worstScore}점 · 걸린 곳 합계 ${stats.totalHits}개`,
    `- 등급 분포: 낮음 ${stats.grades['낮음']}개 · 보통 ${stats.grades['보통']}개 · 높음 ${stats.grades['높음']}개`,
    ...(archived > 0 ? [`- 보관된 기록 ${archived}개`] : []),
  ];
}

export function markdownList(records: readonly CheckSummary[], generatedAt: number = Date.now(), criteria = ''): string {
  const lines = [
    '# 내 검사 기록',
    '',
    `- 기록 ${records.length}개 · ${formatDay(generatedAt)} 기준`,
    ...(criteria === '' ? [] : [`- 조건: ${oneLine(criteria)}`]),
    ...summaryLines(records),
    '',
  ];
  if (records.length === 0) {
    lines.push('저장한 기록이 없습니다.');
    return lines.join('\n');
  }
  lines.push('| 제목 | 장르 | 점수 | 등급 | 걸린 곳 | 저장일 | 메모 |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const record of records) {
    lines.push(
      `| ${cell(record.title)} | ${record.genre} | ${record.score} | ${record.grade} | ${record.hitCount} | ${formatDay(record.createdAt)} | ${cell(record.memo)} |`,
    );
  }
  return lines.join('\n');
}
