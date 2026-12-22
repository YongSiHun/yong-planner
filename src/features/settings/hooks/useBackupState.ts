import { useExportOperation } from '../../../hooks/useExportOperation';
import { showDialog } from '../../../components/ui';
import type { PlannerBackup } from '../../../services/backup';
import { useBackupActions } from './useBackupActions';
import { restoreErrorMessage } from '../../../services/backup/errors';
// 전체 백업과 복원의 진행 상태와 확인 관리.
export function useBackupState() {
  const { choose, restore, backup: backupAll } = useBackupActions();
  const { busy: isBusy, run: runAction, progress, runExport } = useExportOperation();

  // 복원 실행을 잠그고 유형에 맞는 오류 표시.
  async function runRestore(action: () => Promise<void>) {
    await runAction(async () => {
      try {
        await action();
      } catch (error) {
        showDialog('복원 실패', restoreErrorMessage(error));
      }
    });
  }

  // 백업을 적용하고 완료를 안내.
  async function restoreBackup(data: PlannerBackup) {
    await restore(data);
    showDialog(
      '복원 완료',
      data.kind === 'notes'
        ? '메모를 불러왔습니다.'
        : '백업 데이터를 불러왔습니다.' +
            (data.correctedAlarms
              ? '\n시간이나 내용이 없는 일정의 알람 ' + data.correctedAlarms + '개를 해제했어요.'
              : ''),
    );
  }

  // 선택 파일 종류에 맞게 복원이나 교체 확인 실행.
  async function handleRestore() {
    const backup = await choose();
    const hasBackup = backup !== null;

    if (!hasBackup) {
      return;
    }

    const notes = backup.kind === 'notes';

    if (notes) {
      await restoreBackup(backup);

      return;
    }

    confirmRestore(backup);
  }

  // 월 또는 전체 데이터를 교체하기 전에 확인.
  function confirmRestore(backup: PlannerBackup) {
    const monthly = backup.month !== undefined;

    showDialog(
      monthly ? backup.month + ' 일정 복원' : '전체 데이터 복원',
      monthly
        ? '이 달의 일정과 공휴일 설정을 백업 내용으로 교체할까요?'
        : '현재 일정, 메모와 설정을 백업 내용으로 교체할까요? 복원 후에는 되돌릴 수 없어요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: monthly ? '해당 월 교체' : '전체 교체',
          style: 'destructive',
          // 확정된 데이터 복원 시작.
          onPress: () => {
            void runRestore(() => restoreBackup(backup));
          },
        },
      ],
    );
  }

  return {
    isBusy,
    progress,
    // 전체 백업을 시작하기 전에 범위 안내.
    handleBackup: () =>
      showDialog(
        '전체 데이터 백업',
        '모든 일정, 메모와 설정을 ZIP 파일로 저장해요. 데이터가 많으면 시간이 걸릴 수 있어요.',
        [
          { text: '취소', style: 'cancel' },
          {
            text: '백업 시작',
            // 확정된 전체 백업 시작.
            onPress: () => {
              void runExport(backupAll);
            },
          },
        ],
      ),
    // 파일 선택부터 복원 실행을 시작.
    handleRestore: () => {
      void runRestore(handleRestore);
    },
  };
}
