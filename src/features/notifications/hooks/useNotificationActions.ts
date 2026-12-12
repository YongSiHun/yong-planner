import { showToast } from '../../../components/ui';
import {
  clearScheduleAlarms,
  changeNotificationPreference,
  refreshNotificationPermissions,
  syncNotifications,
  openSystemNotificationSettings,
} from '../controllers/notifications';
import type { NotificationPreferences } from '../types';

// 알림 동작 오류를 UI에 보고.
async function run(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (error) {
    const message = error instanceof Error ? error.message : '알림 설정을 확인해 주세요.';

    showToast(message);
  }
}
const actions = {
  clearAlarms: clearScheduleAlarms,
  // 선택한 알림 옵션의 갱신 요청.
  change: (key: keyof NotificationPreferences, enabled: boolean) =>
    run(() => changeNotificationPreference(key, enabled)),
  // 기기의 알림 권한 변경 사항 새로고침.
  refresh: () => run(refreshNotificationPermissions),
  // 실패한 알림 예약을 다시 동기화.
  retry: () => run(syncNotifications),
  // 기기 알림 설정 화면 열기.
  openSettings: () => run(openSystemNotificationSettings),
};

// 알림 화면에 사용할 명령 노출.
export function useNotificationActions() {
  return actions;
}
