import { Label } from '../../../components/ui';
import { usePlanner } from '../../../stores/planner';
import { useBackupState } from '../hooks/useBackupState';
import { BackupSection } from './BackupSection';

// 전체 백업·복원 동작과 도움말 표시.
export function BackupSettings() {
  const actions = useBackupState();
  const isRestoring = usePlanner((state) => state.restoring);
  const isDisabled = actions.isBusy || isRestoring;

  return (
    <BackupSection
      disabled={isDisabled}
      title="데이터 백업 · 복원"
      helpTitle="백업과 복원 도움말"
      restoreLabel="JSON / ZIP 파일로 복원"
      backupLabel={actions.progress || (actions.isBusy ? '처리 중…' : '전체 데이터 백업 (ZIP)')}
      description="월별 일정과 메모는 JSON, 전체 데이터는 ZIP으로 복원할 수 있어요."
      onRestore={actions.handleRestore}
      onBackup={actions.handleBackup}
    >
      <Label>
        월별 일정은 원하는 달에서 메뉴 → 이 달 일정 내보내기 → JSON 백업 공유를 선택하세요.
      </Label>
      <Label>전체 백업 ZIP에는 일정, 반복 규칙, 메모와 설정이 들어 있어요.</Label>
      <Label>
        파일이 보이지 않으면 먼저 기기에 내려받고 다운로드 폴더나 파일 앱에서 찾아보세요.
      </Label>
      <Label>전체 복원을 하면 현재의 일정, 메모와 설정이 백업 내용으로 교체돼요.</Label>
    </BackupSection>
  );
}
