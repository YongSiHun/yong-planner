import { showDialog } from '../../../components/ui';
import { useAsyncOperation } from '../../../hooks/useAsyncOperation';
import { usePlanner } from '../../../stores/planner';
import { exportMemoBackup, importMemoBackup } from '../controllers/backup';

export function useMemoBackupState() {
  const unavailable = usePlanner((state) => state.restoring || !state.ready);
  const { busy, run } = useAsyncOperation(unavailable);

  async function restore() {
    const restored = await importMemoBackup();

    if (restored) {
      showDialog('메모 복원 완료', '백업 파일의 메모를 불러왔습니다.');
    }
  }

  return {
    busy,
    disabled: busy || unavailable,
    restore: () => run(restore),
    backup: () => run(exportMemoBackup),
  };
}
