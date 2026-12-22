import { WriteQueue } from '../../../services/WriteQueue';
import { createHolidayService } from '../../../services/holiday';
import { useNotificationStore as ui } from '../../../stores/notifications';
import { usePlanner } from '../../../stores/planner';
import {
  configureNotificationPresentation,
  createNativeNotificationPort,
  prepareNotificationChannels,
  readNotificationPermissions,
} from '../data/native';
import { NOTIFICATION_PREFIX, alarmScheduleKey, buildNotificationPlan } from '../services/plan';
import { reconcileNotifications } from '../services/reconcile';
import type { NotificationPreferences } from '../types';
import type { PlannerData } from '../../planner/types';
import { initializeNotifications, reportFailure } from './notificationState';

const queue = new WriteQueue();

let timer: ReturnType<typeof setTimeout> | undefined;

// 현재 일정과 권한으로 기기 알림 예약을 갱신.
async function synchronize(): Promise<void> {
  await initializeNotifications();
  const planner = usePlanner.getState();
  const ready = planner.ready && !planner.restoring;

  if (!ready) {
    return;
  }
  const preferences = ui.getState().preferences;
  const permission = await readNotificationPermissions();
  const scheduling = effectivePreferences(preferences, permission);

  await configureNotificationPresentation();
  await prepareNotificationChannels();
  const holidays = createHolidayService(planner.data.holidayOverrides);
  const plan = buildNotificationPlan(planner.data, scheduling, new Date(), holidays);
  const port = await createNativeNotificationPort(scheduling);

  await reconcileNotifications(port, plan, JSON.stringify(scheduling));
  ui.setState({
    permission,
    count: plan.pending.length,
    alarmCounts: permission.granted
      ? {
          scheduled: plan.pending.filter((item) => item.kind === 'alarm').length,
          unscheduled: plan.unscheduledAlarms,
        }
      : null,
    truncated: plan.truncated,
    error: null,
  });
}

// 알림 동기화를 큐에 넣어 순서대로 실행.
export function syncNotifications(): Promise<void> {
  clearTimeout(timer);

  return queue.enqueue(synchronize).catch((error: unknown) => {
    throw reportFailure(error);
  });
}

// 연속된 알림 변경을 묶어 재예약.
function scheduleSync(force = false): void {
  clearTimeout(timer);
  const preferences = ui.getState().preferences;
  const enabled =
    displayEnabled(preferences) ||
    preferences.alarms ||
    usePlanner.getState().data.dailyPlanItems.some((item) => item.alarm);

  const shouldSkip = !enabled && !force;

  if (shouldSkip) {
    return;
  }
  timer = setTimeout(() => {
    void syncNotifications().catch(() => {});
  }, 1000);
}

// 일정 변경과 시간 경과를 알림 동기화에 연결.
export function startNotificationSync(): () => void {
  let disposed = false;

  const unsubscribe = usePlanner.subscribe((state, previous) => {
    const changed =
      state.ready && (!previous.ready || notificationDataChanged(state.data, previous.data));

    if (changed) {
      scheduleSync(true);
    }
  });
  const interval = setInterval(scheduleSync, 60_000);

  void initializeNotifications()
    .then(() => {
      if (!disposed) {
        scheduleSync();
      }
    })
    .catch(() => {});

  return () => {
    disposed = true;
    unsubscribe();
    clearInterval(interval);
    clearTimeout(timer);
  };
}

// 시스템 권한으로 실제 적용할 알림 설정 계산.
function effectivePreferences(
  preferences: NotificationPreferences,
  permission: { granted: boolean; exact: boolean },
): NotificationPreferences {
  return {
    ...preferences,
    summary: preferences.summary && permission.granted,
    lockScreen: false,
    alarms: permission.granted,
    exact: preferences.exact && permission.exact,
  };
}

// 활성 알림이 있을 때 예약 갱신 완료를 기다림.
export function flushEnabledNotifications(): Promise<void> {
  const preferences = ui.getState().preferences;
  const enabled =
    displayEnabled(preferences) ||
    preferences.alarms ||
    usePlanner.getState().data.dailyPlanItems.some((item) => item.alarm);

  return enabled ? syncNotifications() : Promise.resolve();
}

// 대상 알람을 기기 예약과 알림 목록에서 제거.
export function removeAlarmNotifications(ids?: ReadonlySet<string>): Promise<void> {
  clearTimeout(timer);

  return queue
    .enqueue(async () => {
      await initializeNotifications();
      const port = await createNativeNotificationPort(ui.getState().preferences);
      const matches = alarmMatcher(ids);
      const [pending, presented] = await Promise.all([port.pending(), port.presented()]);
      const results = await Promise.allSettled([
        ...pending.filter((item) => matches(item.id)).map((item) => port.cancel(item.id)),
        ...presented.filter((item) => matches(item.id)).map((item) => port.dismiss(item.id)),
      ]);
      const failure = results.find((result) => result.status === 'rejected');

      if (failure) {
        throw failure.reason;
      }
      await synchronize();
    })
    .catch((error: unknown) => {
      throw reportFailure(error);
    });
}

// 앱 소유 알람 중 지정된 일정의 식별자 판별.
function alarmMatcher(ids: ReadonlySet<string> | undefined) {
  const suffixes = ids && new Set([...ids].map(alarmScheduleKey));

  return (id: string) =>
    id.startsWith(NOTIFICATION_PREFIX + 'alarm:') &&
    (!suffixes || suffixes.has(id.slice(id.lastIndexOf(':') + 1)));
}

// 일정 요약 알림 활성 여부 조회.
function displayEnabled(preferences: NotificationPreferences): boolean {
  return preferences.summary;
}

// 알림을 다시 계산해야 하는 일정 변경 판별.
function notificationDataChanged(current: PlannerData, previous: PlannerData): boolean {
  const keys = [
    'dailyPlanItems',
    'recurringPlans',
    'recurringPlanExceptions',
    'dailyPlanOrders',
    'holidayOverrides',
  ] as const;

  return (
    current.settings.timeFormat !== previous.settings.timeFormat ||
    keys.some((key) => current[key] !== previous[key])
  );
}
