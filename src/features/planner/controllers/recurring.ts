import { ensureScheduleLength } from '../../../services/schedule';
import { readRecurringPlan, readException } from '../../../services/backup/recurringValidation';
import { parseDate } from '../../../utils/date';
import type { PlannerData, RecurringPlan, RecurringPlanException } from '../types';
import { updatePlanner } from './persistence';

// 반복 일정의 규칙을 검증하고 저장.
export function saveRecurring(input: RecurringPlan): void {
  ensureScheduleLength(input.title);
  const plan = readRecurringPlan(input);

  updatePlanner(
    (data) => ({
      ...data,
      recurringPlans: [...data.recurringPlans.filter((item) => item.id !== plan.id), plan],
    }),
    true,
  );
}

// 반복 일정과 연결된 예외·순서를 삭제.
export function deleteRecurring(id: string): void {
  updatePlanner(
    (data) => ({
      ...data,
      recurringPlans: data.recurringPlans.filter((plan) => plan.id !== id),
      recurringPlanExceptions: data.recurringPlanExceptions.filter(
        (item) => item.recurringPlanId !== id,
      ),
    }),
    true,
  );
}

// 하루 반복 일정의 수정이나 취소를 저장.
export function saveException(
  id: string,
  date: string,
  input: RecurringPlanException | null,
): void {
  parseDate(date);
  const exception = input ? validateException(id, date, input) : null;

  updatePlanner((data) => withException(data, id, date, exception), true);
}

// 해당 날짜의 반복 예외가 유효한지 검증.
function validateException(id: string, date: string, input: RecurringPlanException) {
  const hasTitle = input.title !== undefined;

  if (hasTitle) {
    ensureScheduleLength(input.title!);
  }
  const exception = readException(input, new Set([id]));
  const matchesDate = exception.date === date;

  if (!matchesDate) {
    throw new Error('반복 일정의 날짜를 확인해 주세요.');
  }

  return exception;
}

// 날짜별 예외를 새 목록에 적용.
function withException(
  data: PlannerData,
  id: string,
  date: string,
  exception: RecurringPlanException | null,
): PlannerData {
  const orphaned = exception !== null && !data.recurringPlans.some((plan) => plan.id === id);

  if (orphaned) {
    throw new Error('이미 삭제된 반복 일정이에요.');
  }
  const others = data.recurringPlanExceptions.filter(
    (item) => !(item.recurringPlanId === id && item.date === date),
  );

  return { ...data, recurringPlanExceptions: exception ? [...others, exception] : others };
}
