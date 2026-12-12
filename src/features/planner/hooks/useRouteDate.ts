import { useEffect, useRef } from 'react';
import { parseDate } from '../../../utils/date';

// 라우트의 날짜 요청을 중복 없이 처리.
export function useRouteDate(date: unknown, key: unknown, onNavigate: (date: string) => void) {
  const handled = useRef<string | undefined>(undefined);

  useEffect(() => {
    const valid = typeof date === 'string' && typeof key === 'string' && handled.current !== key;

    if (!valid) {
      return;
    }
    handled.current = key;
    try {
      parseDate(date);
      onNavigate(date);
    } catch {}
  }, [date, key, onNavigate]);
}
