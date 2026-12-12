import { Linking, Platform } from 'react-native';
import type * as Notifications from 'expo-notifications';
import type {
  NotificationPreferences,
  NotificationPermissionState,
  PlannedNotification,
} from '../types';
import type { NotificationPort, StoredNotification } from '../services/reconcile';

let runtime: Promise<typeof Notifications> | undefined;

// Expo 네이티브 알림 모듈 조회.
export async function notificationRuntime(): Promise<typeof Notifications> {
  runtime ??= import('expo-notifications').catch((error: unknown) => {
    runtime = undefined;
    throw error;
  });

  return runtime;
}
// 알림 종류에 맞는 Android 채널 선택.
export function channelId(kind: 'summary' | 'alarm', visible: boolean): string {
  return 'yong-' + kind + '-' + (visible ? 'public' : 'hidden') + '-v1';
}
// Android 알림 종류별 채널 준비.
export async function prepareNotificationChannels(): Promise<void> {
  const android = Platform.OS === 'android';

  if (!android) {
    return;
  }
  const native = await notificationRuntime();
  const visibility = native.AndroidNotificationVisibility.SECRET;

  await native.setNotificationChannelAsync(channelId('summary', false), {
    name: '오늘 일정',
    importance: native.AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
    showBadge: false,
    lockscreenVisibility: visibility,
  });
  await native.setNotificationChannelAsync(channelId('alarm', false), {
    name: '일정 알람',
    importance: native.AndroidImportance.HIGH,
    enableVibrate: false,
    showBadge: false,
    lockscreenVisibility: visibility,
    bypassDnd: false,
  });
}
// 기기의 표시 권한과 정확한 알람 권한 조회.
export async function readNotificationPermissions(): Promise<NotificationPermissionState> {
  const native = await notificationRuntime();
  const permission = await native.getPermissionsAsync();
  const exact = await native.getExactAlarmPermissionsAsync();

  return {
    granted: permission.granted,
    canAskAgain: permission.canAskAgain,
    exact: exact.granted,
    sound: permission.ios?.allowsSound !== false,
    lockScreen: permission.ios?.allowsDisplayOnLockScreen === true,
  };
}
// 시스템의 알림 권한 대화상자 요청.
export async function askNotificationPermission(
  sound: boolean,
): Promise<NotificationPermissionState> {
  const native = await notificationRuntime();
  const current = await readNotificationPermissions();
  const needsPrompt = needsNotificationPrompt(current, sound);
  const mayRequest = current.canAskAgain || current.granted;
  const canPrompt = needsPrompt && mayRequest;

  if (canPrompt) {
    await native.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowSound: sound,
        allowBadge: false,
        allowCriticalAlerts: false,
        allowProvisional: false,
      },
    });
  }

  return readNotificationPermissions();
}
// 정확한 알람 권한을 위한 시스템 설정 열기.
export async function askExactAlarmPermission(): Promise<NotificationPermissionState> {
  const native = await notificationRuntime();

  await native.requestExactAlarmPermissionsAsync();

  return readNotificationPermissions();
}
// 앱 실행 중 사용할 알림 표시 규칙 설정.
export async function configureNotificationPresentation(): Promise<void> {
  const native = await notificationRuntime();

  native.setNotificationHandler({
    // 알림별 화면 표시와 소리 동작 반환.
    handleNotification: async (notification) => {
      const alarm = notification.request.content.data?.kind === 'alarm';

      return {
        shouldShowBanner: alarm,
        shouldShowList: true,
        shouldPlaySound: alarm,
        shouldSetBadge: false,
      };
    },
  });
}

// 기기 알림 레코드를 앱 모델로 변환.
function stored(request: Notifications.NotificationRequest): StoredNotification {
  const fingerprint = request.content.data?.fingerprint;

  return {
    id: request.identifier,
    fingerprint: typeof fingerprint === 'string' ? fingerprint : '',
  };
}

// 예약 계획을 네이티브 알림 트리거로 변환.
function triggerFor(
  native: typeof Notifications,
  item: PlannedNotification,
  preferences: NotificationPreferences,
): Notifications.NotificationTriggerInput {
  const channel = channelId(item.kind, false);
  const immediate = item.at === null;

  if (immediate) {
    return immediateTrigger(channel);
  }

  return {
    type: native.SchedulableTriggerInputTypes.DATE,
    date: item.at!,
    channelId: channel,
    delivery: preferences.exact && item.kind === 'alarm' ? 'alarmClock' : 'bestEffort',
  };
}
// 기기의 예약·표시·삭제 동작을 어댑터로 구성.
export async function createNativeNotificationPort(
  preferences: NotificationPreferences,
): Promise<NotificationPort> {
  const native = await notificationRuntime();

  return {
    // 대기 중인 예약 목록 조회.
    pending: async () => (await native.getAllScheduledNotificationsAsync()).map(stored),
    // 알림 센터에 표시된 알림 목록 조회.
    presented: async () =>
      (await native.getPresentedNotificationsAsync()).map((item) => stored(item.request)),
    // 지정한 기기 알림 예약 취소.
    cancel: (id) => native.cancelScheduledNotificationAsync(id),
    // 지정한 표시 알림을 알림 센터에서 제거.
    dismiss: (id) => native.dismissNotificationAsync(id),
    // 알림을 기기에 예약.
    schedule: async (item, fingerprint) => {
      await native.scheduleNotificationAsync({
        identifier: item.id,
        content: {
          title: item.title,
          body: item.body,
          sound: item.kind === 'alarm',
          data: {
            kind: item.kind,
            date: item.date,
            fingerprint,
            hasSchedules: item.hasSchedules ?? true,
          },
          threadIdentifier: 'yong-' + item.kind,
        },
        trigger: triggerFor(native, item, preferences),
      });
    },
  };
}
// 시스템 앱 알림 설정 열기.
export function openSystemNotificationSettings(): Promise<void> {
  return Linking.openSettings();
}

// 즉시 알림에 플랫폼별 트리거 적용.
function immediateTrigger(channel: string): Notifications.NotificationTriggerInput {
  return Platform.OS === 'android' ? { channelId: channel } : null;
}

// 알림 권한 요청이 필요한지 확인.
function needsNotificationPrompt(permission: NotificationPermissionState, sound: boolean): boolean {
  return !permission.granted || (sound && !permission.sound);
}
