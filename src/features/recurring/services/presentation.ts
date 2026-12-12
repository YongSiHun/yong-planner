import { validTime, weekdays } from '../../../utils/date';
import type { RecurringPlan } from '../../planner/types';

// 반복 일정 초안의 제목·시간·기간을 검증.
export function recurringDraftError(plan: RecurringPlan): string | null {
  const hasTitle = plan.title.trim().length > 0;
  const errors = [
    !hasTitle ? '일정 이름을 입력해 주세요.' : null,
    !validTime(plan.time) ? '시간은 24시간제 HH:mm 형식으로 입력해 주세요.' : null,
    recurringDayError(plan),
  ];

  return errors.find((error) => error !== null) ?? null;
}

// 반복 요일 선택의 유효성 확인.
function recurringDayError(plan: RecurringPlan): string | null {
  const needsWeekday = plan.holidayPolicy !== 'only' && plan.weekdays.length === 0;

  return needsWeekday ? '반복할 요일을 선택해 주세요.' : null;
}

// 지정 요일의 반복 선택 여부 전환.
export function toggleWeekday(days: number[], day: number): number[] {
  const isSelected = days.includes(day);

  if (isSelected) {
    return days.filter((value) => value !== day);
  }

  return [...days, day].sort((first, second) => first - second);
}

// 반복 일정의 요일·시간·기간을 요약.
export function getRecurringSummary(plan: RecurringPlan): string {
  const usesHolidaysOnly = plan.holidayPolicy === 'only';

  if (usesHolidaysOnly) {
    return '공휴일만';
  }

  const excludesHolidays = plan.holidayPolicy === 'exclude';
  const holidaySuffix = excludesHolidays ? ' / 공휴일 제외' : '';

  return plan.weekdays.map((day) => weekdays[day]).join(' · ') + holidaySuffix;
}
