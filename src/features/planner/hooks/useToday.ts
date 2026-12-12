import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { today } from '../../../utils/date';

// 날짜가 바뀌면 플래너의 오늘 상태 갱신.
export function useToday(): string {
  const [currentDate, setCurrentDate] = useState(today);

  useEffect(() => {
    // 기기의 오늘 날짜를 상태에 반영.
    const refreshToday = () => setCurrentDate(today());
    const interval = setInterval(refreshToday, 60000);
    const subscription = AppState.addEventListener('change', (state) => {
      const isActive = state === 'active';

      if (!isActive) {
        return;
      }

      refreshToday();
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return currentDate;
}
