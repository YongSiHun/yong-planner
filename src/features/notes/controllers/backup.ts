import type { ExportProgress } from '../../../services/export/types';
import { chooseBackup } from '../../../data/export/backupFiles';
import { shareFile } from '../../../data/export/files';
import { createNotesBackup, mergeNotesBackup } from '../../../services/backup/notes';
import { usePlanner } from '../../../stores/planner';
import { flushPlanner, updatePlanner } from '../../planner/controllers/persistence';

// 메모만 추려 복원 가능한 파일로 공유.
export async function exportMemoBackup(progress?: ExportProgress) {
  await flushPlanner();
  const json = createNotesBackup(usePlanner.getState().data);

  await shareFile('yongplanner-notes.json', json, 'application/json', progress);
}

// 선택한 백업의 메모를 현재 데이터에 병합.
export async function importMemoBackup() {
  const backup = await chooseBackup();

  if (!backup) {
    return false;
  }
  const notesOnly = backup.kind === 'notes';

  if (!notesOnly) {
    throw new Error('메모 설정에서 내보낸 JSON 백업을 선택해 주세요.');
  }
  const state = usePlanner.getState();
  const unavailable = !state.ready || state.restoring;

  if (unavailable) {
    throw new Error('데이터 준비가 끝나면 다시 시도해 주세요.');
  }
  updatePlanner((current) => mergeNotesBackup(current, backup));
  await flushPlanner();

  return true;
}
