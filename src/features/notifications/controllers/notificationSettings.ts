import { useNotificationStore as ui } from '../../../stores/notifications';
import { usePlanner } from '../../../stores/planner';
import { readNotificationPermissions } from '../data/native';
import { saveNotificationPreferences } from '../data/preferences';
import type { NotificationPreferences } from '../types';
import { initializeNotifications, reportFailure } from './notificationState';
import { syncNotifications } from './notificationSync';
import { ensurePermission, ensureExactPermission } from './notificationPermissions';
import { runPreferenceChange } from './notificationChanges';

// 알림 옵션 변경과 기기 예약 동기화.
export async function changeNotificationPreference(
  key: keyof NotificationPreferences,
  enabled: boolean,
): Promise<void> {
  await runPreferenceChange(async () => {
    const next = await preparePreferenceChange(key, enabled);

    await saveNotificationPreferences(next);
    ui.setState({ preferences: next });
    await syncNotifications();
  });
}

// 기기의 최신 알림 권한 조회.
export async function refreshNotificationPermissions(): Promise<void> {
  try {
    await initializeNotifications();
    ui.setState({ permission: await readNotificationPermissions() });
    const preferences = ui.getState().preferences;
    const enabled =
      displayEnabled(preferences) ||
      preferences.alarms ||
      usePlanner.getState().data.dailyPlanItems.some((item) => item.alarm);

    if (enabled) {
      await syncNotifications();
    }
  } catch (error) {
    throw reportFailure(error);
  }
}

// 변경할 알림 옵션에 필요한 권한 확인.
async function preparePreferenceChange(
  key: keyof NotificationPreferences,
  enabled: boolean,
): Promise<NotificationPreferences> {
  const next = { ...ui.getState().preferences, [key]: enabled };
  const needsPermission = enabled && ['summary', 'alarms', 'lockScreen'].includes(key);

  if (needsPermission) {
    await ensurePermission(next);
  }
  const needsExact = enabled && key === 'exact';

  if (needsExact) {
    await ensureExactPermission();
  }

  return normalizePreferences(next);
}

// 함께 적용할 알림 옵션 조합 정리.
function normalizePreferences(preferences: NotificationPreferences): NotificationPreferences {
  return { ...preferences, lockScreen: false, exact: preferences.exact && preferences.alarms };
}

// 일정 요약 표시 설정 조회.
function displayEnabled(preferences: NotificationPreferences): boolean {
  return preferences.summary;
}
