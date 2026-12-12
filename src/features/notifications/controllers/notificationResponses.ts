import type { NotificationResponse } from 'expo-notifications';
import { notificationRuntime } from '../data/native';
import { notificationResponseDate, ownedResponse } from '../services/response';

// 알림에서 열린 날짜를 전달하는 이벤트 구독.
export function subscribeNotificationDates(onDate: (date: string) => void): () => void {
  let disposed = false;
  let remove: (() => void) | undefined;

  void notificationRuntime()
    .then((native) => {
      if (disposed) {
        return;
      }
      // 알림 응답의 날짜를 확인하고 중복 전달 방지.
      const handle = (response: NotificationResponse | null) => {
        const owned = !disposed && ownedResponse(response);

        if (!owned) {
          return;
        }
        const date = notificationResponseDate(response!);

        if (date) {
          onDate(date);
        }
        native.clearLastNotificationResponse();
      };
      const listener = native.addNotificationResponseReceivedListener(handle);

      remove = () => listener.remove();
      handle(native.getLastNotificationResponse());
    })
    .catch(() => {});

  return () => {
    disposed = true;
    remove?.();
  };
}
