import type { ExportProgress } from '../../../services/export/types';
import { chooseBackup } from '../../../data/export/backupFiles';
import { exportFullBackup } from '../../../data/export/files';
import { mergeNotesBackup } from '../../../services/backup/notes';
import { flushPlanner } from '../../planner/controllers/persistence';
import { mergeMonthBackup, type PlannerBackup } from '../../../services/backup';
import { usePlanner } from '../../../stores/planner';
import { restorePlanner } from '../../planner/controllers/planner';

export const choosePlannerBackup = chooseBackup;
// 백업 종류에 맞게 데이터를 복원.
export async function restorePlannerBackup(backup: PlannerBackup): Promise<void> {
  await flushPlanner();
  const current = usePlanner.getState().data;
  const data = restoredData(current, backup);

  await restorePlanner(data);
}

// 복원 범위에 따라 현재 데이터와 백업을 조합.
function restoredData(current: PlannerBackup, backup: PlannerBackup) {
  const notes = backup.kind === 'notes';

  if (notes) {
    return mergeNotesBackup(current, backup);
  }

  return backup.month === undefined ? backup : mergeMonthBackup(current, backup);
}

// 최신 데이터를 저장한 뒤 전체 백업 공유.
export async function backupAllPlannerData(progress?: ExportProgress): Promise<void> {
  await flushPlanner();
  await exportFullBackup(usePlanner.getState().data, progress);
}
