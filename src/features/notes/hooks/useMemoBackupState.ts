import { showDialog } from '../../../components/ui';
import { useExportOperation } from '../../../hooks/useExportOperation';
import { usePlanner } from '../../../stores/planner';
import { exportMemoBackup, importMemoBackup } from '../controllers/backup';

// 메모 백업 진행 상태와 명령을 연결.
export function useMemoBackupState() {
  const unavailable = usePlanner((state) => state.restoring || !state.ready);
  const { busy, run, progress, runExport } = useExportOperation(unavailable);

  // 메모 파일을 가져오고 완료를 안내.
  async function restore() {
    const restored = await importMemoBackup();

    if (restored) {
      showDialog('메모 복원 완료', '백업 파일의 메모를 불러왔습니다.');
    }
  }

  return {
    busy,
    progress,
    disabled: busy || unavailable,
    // 중복 실행을 막으며 메모 복원 시작.
    restore: () => run(restore),
    // 중복 실행을 막으며 메모 백업 시작.
    backup: () => runExport(exportMemoBackup),
  };
}
