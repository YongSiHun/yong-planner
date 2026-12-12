import { useDeferredValue, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { usePlanner } from '../../../stores/planner';
import { groupSearchResults, searchPlans } from '../services/search';
import { useHolidays } from './useHolidays';
import type { PlannerData } from '../types';

const emptySections: ReturnType<typeof groupSearchResults> = [];

// 검색에 필요한 플래너 데이터와 휴일 참조 선택.
function searchData(data: PlannerData) {
  return {
    dailyPlanItems: data.dailyPlanItems,
    recurringPlans: data.recurringPlans,
    recurringPlanExceptions: data.recurringPlanExceptions,
    memos: data.memos,
  };
}

// 검색어에 맞춰 일정과 메모 조회 결과 계산.
export function usePlannerSearch() {
  const [query, setQuery] = useState('');
  const input = query.trim();
  const searchQuery = useDeferredValue(input);
  const hasQuery = input.length > 0;
  const searching = hasQuery && input !== searchQuery;
  const data = usePlanner(useShallow((state) => searchData(state.data)));
  const timeFormat = usePlanner((state) => state.data.settings.timeFormat ?? '24h');
  const holidays = useHolidays();
  const sections = useMemo(
    () => groupSearchResults(searchPlans(data, searchQuery, holidays)),
    [data, searchQuery, holidays],
  );

  return {
    query,
    setQuery,
    sections: hasQuery ? sections : emptySections,
    searching,
    hasQuery,
    timeFormat,
  };
}
