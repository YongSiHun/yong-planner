import { showDeleteDialog, showToast } from '../../../components/ui';
import { useAsyncOperation } from '../../../hooks/useAsyncOperation';
import { useNotificationActions } from '../../notifications/hooks/useNotificationActions';

// 설정 화면의 일정 알람 상태와 해제 명령 연결.
export function useAlarmSettings() {
  const { clearAlarms } = useNotificationActions();
  const { busy, run } = useAsyncOperation();

  // 전체 일정 알람 해제 전에 확인.
  function requestDelete() {
    showDeleteDialog('모든 일정의 알람을 삭제합니다. 일정과 설정된 시간은 유지됩니다.', () => {
      void run(async () => {
        await clearAlarms();
        showToast('모든 알람을 삭제했어요.');
      });
    });
  }

  return { busy, requestDelete };
}
