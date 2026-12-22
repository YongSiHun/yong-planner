import { Label } from '../../../components/ui';
import { BackupSection } from '../../settings/components/BackupSection';
import { useMemoBackupState } from '../hooks/useMemoBackupState';

// 메모 전용 백업과 가져오기 메뉴 표시.
export function MemoBackupSettings() {
  const actions = useMemoBackupState();

  return (
    <BackupSection
      title="메모 백업 · 복원"
      helpTitle="메모 백업 방법"
      disabled={actions.disabled}
      restoreLabel="JSON 파일로 복원"
      backupLabel={actions.progress || (actions.busy ? '처리 중…' : '메모 내보내기 (JSON)')}
      description="같은 메모는 백업 내용으로 갱신하고, 기기에만 있는 메모는 유지합니다."
      onRestore={actions.restore}
      onBackup={actions.backup}
    >
      <Label>
        메모 내보내기를 눌러 일반 메모와 휴지통의 복구 가능한 메모를 JSON 파일로 저장하세요.
      </Label>
      <Label>가져오려면 JSON 파일로 복원을 누르고 저장한 메모 백업을 선택하세요.</Label>
    </BackupSection>
  );
}
