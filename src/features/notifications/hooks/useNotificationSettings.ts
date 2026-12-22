import { useEffect } from 'react';
import { useNotificationStore } from '../../../stores/notifications';
import { useNotificationActions } from './useNotificationActions';

// 알림 설정 조회 결과와 화면 동작 연결.
export function useNotificationSettings() {
  const preferences = useNotificationStore((state) => state.preferences);
  const permission = useNotificationStore((state) => state.permission);
  const ready = useNotificationStore((state) => state.ready);
  const busy = useNotificationStore((state) => state.busy);
  const error = useNotificationStore((state) => state.error);
  const alarmCounts = useNotificationStore((state) => state.alarmCounts);
  const actions = useNotificationActions();

  useEffect(() => {
    void actions.refresh();
  }, [actions]);

  return { alarmCounts, preferences, permission, ready, busy, error, ...actions };
}
