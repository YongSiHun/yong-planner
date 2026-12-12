import { useMemo } from 'react';
import { createHolidayService } from '../../../services/holiday';
import { usePlanner } from '../../../stores/planner';

// 공휴일 설정으로 날짜 조회 서비스를 구성.
export function useHolidays() {
  const overrides = usePlanner((state) => state.data.holidayOverrides);

  return useMemo(() => createHolidayService(overrides), [overrides]);
}
