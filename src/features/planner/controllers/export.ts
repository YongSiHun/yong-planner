import type { ExportProgress, ExportFormat } from '../../../services/export/types';
import { exportMonth } from '../../../data/export/files';
import { usePlanner } from '../../../stores/planner';
import { flushPlanner } from './persistence';

// 밀린 변경을 저장하고 월 일정 내보내기 실행.
export async function exportPlannerMonth(
  month: string,
  format: ExportFormat,
  progress?: ExportProgress,
): Promise<void> {
  await flushPlanner();
  await exportMonth(usePlanner.getState().data, month, format, progress);
}
