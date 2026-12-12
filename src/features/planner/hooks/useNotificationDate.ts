import { useLocalSearchParams } from 'expo-router';
import { useRouteDate } from './useRouteDate';

// 알림에서 선택한 날짜를 플래너 열기에 연결.
export function useNotificationDate(onNavigate: (date: string) => void) {
  const { notificationDate, notificationKey } = useLocalSearchParams<{
    notificationDate?: string;
    notificationKey?: string;
  }>();

  useRouteDate(notificationDate, notificationKey, onNavigate);
}
