import { selectedDailyItems } from './selectionProjection';
import { createHolidayService } from '../../../services/holiday';
import type { PlannerData } from '../types';
import { plansForDate } from './plans';
import { parseScheduleTimePrefix } from './time';

export const COPY_DUPLICATE_MESSAGE = '이미 같은 일정이 있는 날짜에는 복사할 수 없어요.';

// 복사 충돌을 비교할 일정 내용과 시간 키 생성.
export function copyScheduleKey(item: {
  content: string;
  time?: string | null;
  kind?: string;
}): string {
  const recurringTime = item.kind === 'recurring' && Boolean(item.time);
  const content = recurringTime ? parseScheduleTimePrefix(item.content).content : item.content;

  return JSON.stringify([content.trim(), item.time ?? null]);
}

// 날짜에 같은 일정이 이미 있는지 검사.
export function hasCopyConflict(
  data: PlannerData,
  ids: ReadonlySet<string>,
  date: string,
): boolean {
  return copyConflictChecker(data, ids)(date);
}

// 여러 복사 대상 날짜의 충돌을 조회할 검사기 생성.
export function copyConflictChecker(data: PlannerData, ids: ReadonlySet<string>) {
  const sourceKeys = new Set(selectedDailyItems(data.dailyPlanItems, ids).map(copyScheduleKey));
  const holidays = createHolidayService(data.holidayOverrides);

  return (date: string) =>
    plansForDate(data, date, holidays).some((item) => sourceKeys.has(copyScheduleKey(item)));
}
