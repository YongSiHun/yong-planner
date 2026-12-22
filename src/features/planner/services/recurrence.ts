import type { HolidayService } from '../../../services/holiday';
import { weekday } from '../../../utils/date';
import type { PlanEntry, RecurringPlan, RecurringPlanException } from '../types';

// 날짜가 반복 일정의 시작일과 종료일 사이인지 확인.
function isWithinPeriod(plan: RecurringPlan, date: string): boolean {
  const hasStarted = date >= plan.startDate;
  const hasNotEnded = plan.endDate === null || date <= plan.endDate;

  return hasStarted && hasNotEnded;
}

// 요일과 휴일 설정에 따라 반복 일정 발생 여부 결정.
export function occursOn(plan: RecurringPlan, date: string, holidays: HolidayService): boolean {
  const isActiveDate = isWithinPeriod(plan, date);

  if (!isActiveDate) {
    return false;
  }

  const usesHolidaysOnly = plan.holidayPolicy === 'only';

  if (usesHolidaysOnly) {
    return holidays.isHoliday(date);
  }

  const isSelectedWeekday = plan.weekdays.includes(weekday(date));

  return isSelectedWeekday && (plan.holidayPolicy !== 'exclude' || !holidays.isHoliday(date));
}

// 반복 일정 예외가 해당 규칙과 날짜에 적용되는지 확인.
function matchesException(
  exception: RecurringPlanException | undefined,
  planId: string,
  date: string,
): boolean {
  return exception?.recurringPlanId === planId && exception.date === date;
}

// 날짜 예외가 반영된 반복 시간 반환.
function getRecurringTime(plan: RecurringPlan, exception?: RecurringPlanException): string | null {
  const timeOverride = exception?.time;
  const hasOverride = timeOverride !== undefined;

  if (hasOverride) {
    return timeOverride;
  }

  return plan.time;
}

// 규칙과 해당 날짜 예외로 표시할 반복 일정 구성.
export function recurringEntry(
  plan: RecurringPlan,
  date: string,
  holidays: HolidayService,
  exception?: RecurringPlanException,
): PlanEntry | null {
  const hasMatchingException = matchesException(exception, plan.id, date);
  const applicableException = hasMatchingException ? exception : undefined;
  const isVisible = occursOn(plan, date, holidays) && !applicableException?.cancelled;

  if (!isVisible) {
    return null;
  }

  const title = applicableException?.title ?? plan.title;
  const time = getRecurringTime(plan, applicableException);
  const timePrefix = time ? Number(time.slice(0, 2)) + time.slice(2) + ' ' : '';

  return {
    id: 'recurring:' + plan.id,
    sourceId: plan.id,
    kind: 'recurring',
    time,
    content: timePrefix + title,
    sortKey: plan.sortKey ?? plan.id,
  };
}
