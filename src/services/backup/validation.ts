import { memoInputError } from '../../features/notes/services/validation';
import type {
  PlannerData,
  RecurringPlan,
  RecurringPlanException,
} from '../../features/planner/types';
import {
  readRecord,
  readUniqueList,
  readIdentifier,
  readText,
  readTimestamp,
  ensureValid,
} from './readers';
import { readDailyItem, readOrder } from './dailyValidation';
import { readRecurringPlan, readException } from './recurringValidation';
import { readSettings, readOverride } from './settingsValidation';

export interface ValidatedPlannerSnapshot {
  input: PlannerData;
  data: PlannerData;
}

// 백업 데이터 전체의 일정·예외·설정 관계 검증.
export function validateData(
  input: unknown,
  parseDailyItem = readDailyItem,
  previous?: ValidatedPlannerSnapshot,
): PlannerData {
  const root = readRecord(input);
  const recurringPlans = readField(root, 'recurringPlans', readPlans, previous);
  // Exceptions depend on the parent IDs as well as their own snapshot.
  const linked = recurringPlans === previous?.data.recurringPlans ? previous : undefined;

  return {
    memos: readField(root, 'memos', readMemos, previous),
    dailyPlanItems: readField(
      root,
      'dailyPlanItems',
      (items) => readUniqueList(items, parseDailyItem, (item) => item.id),
      previous,
    ),
    recurringPlans,
    recurringPlanExceptions: readField(
      root,
      'recurringPlanExceptions',
      (items) => readExceptions(items, recurringPlans),
      linked,
    ),
    dailyPlanOrders: readField(
      root,
      'dailyPlanOrders',
      (orders) => readUniqueList(orders, readOrder, (order) => order.date),
      previous,
    ),
    settings: readField(
      root,
      'settings',
      (value) => readSettings(value ?? { theme: 'system' }),
      previous,
    ),
    holidayOverrides: readField(
      root,
      'holidayOverrides',
      (overrides) => readUniqueList(overrides ?? [], readOverride, (override) => override.date),
      previous,
    ),
  };
}
export { ensureValid, readRecord, readText, readTimestamp } from './readers';

// Only immutable snapshots from a successful repository write can reuse validated fields.
function readField<K extends keyof PlannerData>(
  root: Record<string, unknown>,
  key: K,
  parse: (value: unknown) => PlannerData[K],
  previous: ValidatedPlannerSnapshot | undefined,
): PlannerData[K] {
  const value = root[key];
  const unchanged = previous !== undefined && value === previous.input[key];

  return unchanged ? previous.data[key] : parse(value);
}

// 일반과 반복 일정 배열을 읽고 식별자 중복 검사.
function readPlans(input: unknown): RecurringPlan[] {
  return readUniqueList(input, readRecurringPlan, (plan) => plan.id);
}

// 부모 반복 일정이 존재하는 예외만 허용.
function readExceptions(input: unknown, plans: RecurringPlan[]): RecurringPlanException[] {
  const ids = new Set(plans.map((plan) => plan.id));

  return readUniqueList(
    input,
    (value) => readException(value, ids),
    (item) => JSON.stringify([item.recurringPlanId, item.date]),
  );
}

// 백업 메모 배열을 검증하고 기존 스키마 값 보완.
function readMemos(input: unknown) {
  return readUniqueList(input ?? [], readMemo, (memo) => memo.id);
}

// 메모 식별자·타임스탬프·내용 검증.
function readMemo(input: unknown) {
  const memo = readRecord(input);
  const content = readText(memo.content);
  const title = memo.title === undefined ? undefined : readText(memo.title);
  const error = memoInputError(content, title);

  ensureValid(error === null, error ?? '메모가 올바르지 않습니다.');

  return {
    id: readIdentifier(memo.id),
    content,
    updatedAt: readTimestamp(memo.updatedAt),
    ...(memo.createdAt === undefined ? {} : { createdAt: readTimestamp(memo.createdAt) }),
    ...(title === undefined ? {} : { title }),
    ...(memo.deletedAt === undefined ? {} : { deletedAt: readTimestamp(memo.deletedAt) }),
  };
}
