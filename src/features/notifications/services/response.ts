import type { NotificationResponse } from 'expo-notifications';
import { NOTIFICATION_PREFIX } from './plan';
import { parseDate } from '../../../utils/date';

// 앱 소유 알림의 안전한 응답 데이터 확인.
export function ownedResponse(response: NotificationResponse | null): boolean {
  return response?.notification.request.identifier.startsWith(NOTIFICATION_PREFIX) ?? false;
}

// 지원하는 알림에서 이동할 날짜 추출.
export function notificationResponseDate(response: NotificationResponse): string | null {
  const date = response.notification.request.content.data?.date;
  const text = typeof date === 'string';

  if (!text) {
    return null;
  }
  try {
    parseDate(date);

    return date;
  } catch {
    return null;
  }
}
