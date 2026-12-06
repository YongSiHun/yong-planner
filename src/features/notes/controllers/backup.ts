import { chooseBackup, shareFile } from '../../../data/export/files';
import { createNotesBackup, mergeNotesBackup } from '../../../services/backup/notes';
import { usePlanner } from '../../../stores/planner';
import { flushPlanner, updatePlanner } from '../../planner/controllers/persistence';

export async function exportMemoBackup() {
  await flushPlanner();
  const json = createNotesBackup(usePlanner.getState().data);

  await shareFile('yongplanner-notes.json', json, 'application/json');
}

export async function importMemoBackup() {
  const backup = await chooseBackup();

  if (!backup) {
    return false;
  }
  const notesOnly = backup.kind === 'notes';

  if (!notesOnly) {
    throw new Error('메모장에서 내보낸 메모 백업 JSON 파일을 선택해 주세요.');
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
