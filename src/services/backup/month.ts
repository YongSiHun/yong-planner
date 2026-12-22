import type { PlannerData, RecurringPlan } from '../../features/planner/types';
import { monthDates, parseDate } from '../../utils/date';
import { validateData } from './validation';

export type PlannerBackup = PlannerData & {
  month?: string;
  kind?: 'notes' | 'full';
  correctedAlarms?: number;
};

// 월 백업 범위가 올바른지 확인.
export function backupMonth(value: unknown): string {
  const valid = typeof value === 'string' && /^\d{4}-\d{2}$/.test(value);

  if (!valid) {
    throw new Error('백업 월은 YYYY-MM 형식이어야 합니다.');
  }
  parseDate(value + '-01');

  return value;
}

// 요청한 달과 겹치는 일정 및 휴일 데이터 추출.
export function monthData(data: PlannerData, month: string): PlannerBackup {
  const key = backupMonth(month.slice(0, 7));
  const dates = monthDates(key);
  const first = dates[0]!;
  const last = dates[dates.length - 1]!;
  // 날짜가 지정한 월 범위 안에 있는지 확인.
  const inMonth = (item: { date: string }) => item.date.startsWith(key + '-');
  const recurringPlans = data.recurringPlans
    .filter((plan) => plan.startDate <= last && (plan.endDate ?? last) >= first)
    .map((plan) => ({
      ...plan,
      startDate: plan.startDate < first ? first : plan.startDate,
      endDate: plan.endDate === null || plan.endDate > last ? last : plan.endDate,
    }));
  const ids = new Set(recurringPlans.map((plan) => plan.id));

  return {
    ...data,
    month: key,
    memos: [],
    dailyPlanItems: data.dailyPlanItems.filter(inMonth),
    recurringPlans,
    recurringPlanExceptions: data.recurringPlanExceptions.filter(
      (item) => inMonth(item) && ids.has(item.recurringPlanId),
    ),
    dailyPlanOrders: data.dailyPlanOrders.filter(inMonth),
    holidayOverrides: data.holidayOverrides.filter(inMonth),
  };
}

// 반복 규칙이 지정한 월과 겹치는지 확인.
function overlapsMonth(plan: RecurringPlan, first: string, last: string): boolean {
  return plan.startDate <= last && (plan.endDate ?? last) >= first;
}

// 반복 규칙이 월 경계를 넘어 이어지는지 확인.
function extendsPast(plan: RecurringPlan, last: string): boolean {
  return last !== '9999-12-31' && (plan.endDate === null || plan.endDate > last);
}

// 월 경계 밖의 반복 일정은 구간을 나눠 유지한다.
function outsideSegments(plan: RecurringPlan, first: string, last: string, fresh: () => string) {
  const overlaps = overlapsMonth(plan, first, last);

  if (!overlaps) {
    return [plan];
  }
  const segments: RecurringPlan[] = [];
  const hasBefore = plan.startDate < first;
  const hasAfter = extendsPast(plan, last);

  if (hasBefore) {
    const before = new Date(first + 'T12:00:00Z');

    before.setUTCDate(before.getUTCDate() - 1);
    segments.push({ ...plan, endDate: before.toISOString().slice(0, 10) });
  }
  if (!hasAfter) {
    return segments;
  }
  const after = new Date(last + 'T12:00:00Z');
  const id = hasBefore ? fresh() : plan.id;

  after.setUTCDate(after.getUTCDate() + 1);
  segments.push({
    ...plan,
    id,
    sortKey: plan.sortKey ?? plan.id,
    startDate: after.toISOString().slice(0, 10),
  });

  return segments;
}

// 해당 월만 백업 내용으로 교체하고 나머지 월 보존.
export function mergeMonthBackup(current: PlannerData, backup: PlannerBackup): PlannerData {
  const month = backupMonth(backup.month);
  const incoming = monthData(backup, month);
  const dates = monthDates(month);
  const first = dates[0]!;
  const last = dates[dates.length - 1]!;
  // 대상 월 외부의 항목을 선별.
  const outside = (item: { date: string }) => !item.date.startsWith(month + '-');
  const used = new Set(
    [...current.dailyPlanItems, ...current.recurringPlans].map((item) => item.id),
  );
  let serial = 0;
  // 복원 월에 새 식별자가 필요한 반복 규칙 처리.
  const fresh = () => {
    while (used.has('restored-' + serial)) {
      serial++;
    }
    const id = 'restored-' + serial++;

    used.add(id);

    return id;
  };
  const segments = new Map(
    current.recurringPlans.map((plan) => [plan.id, outsideSegments(plan, first, last, fresh)]),
  );
  // 반복 규칙 구간에 충돌 없는 ID 부여.
  const segmentId = (id: string, date: string) =>
    segments.get(id)?.find((plan) => plan.startDate <= date && (plan.endDate ?? date) >= date)
      ?.id ?? id;
  const dailyIds = new Map(incoming.dailyPlanItems.map((item) => [item.id, fresh()]));
  const recurringIds = new Map(incoming.recurringPlans.map((plan) => [plan.id, fresh()]));
  // 변경된 규칙 ID를 표시 순서 키에 반영.
  const orderId = (id: string) => {
    const [kind, ...parts] = id.split(':');
    const source = parts.join(':');
    const ids = kind === 'daily' ? dailyIds : recurringIds;

    return kind + ':' + (ids.get(source) ?? source);
  };

  return validateData({
    ...current,
    dailyPlanItems: [
      ...current.dailyPlanItems.filter(outside),
      ...incoming.dailyPlanItems.map((item) => ({ ...item, id: dailyIds.get(item.id)! })),
    ],
    recurringPlans: [
      ...Array.from(segments.values()).flat(),
      ...incoming.recurringPlans.map((plan) => ({
        ...plan,
        sortKey: plan.sortKey ?? plan.id,
        id: recurringIds.get(plan.id)!,
      })),
    ],
    recurringPlanExceptions: [
      ...current.recurringPlanExceptions
        .filter(outside)
        .filter((item) => (segments.get(item.recurringPlanId)?.length ?? 0) > 0)
        .map((item) => ({ ...item, recurringPlanId: segmentId(item.recurringPlanId, item.date) })),
      ...incoming.recurringPlanExceptions.map((item) => ({
        ...item,
        recurringPlanId: recurringIds.get(item.recurringPlanId)!,
      })),
    ],
    dailyPlanOrders: [
      ...current.dailyPlanOrders.filter(outside).map((order) => ({
        ...order,
        itemIds: order.itemIds.map((id) =>
          id.startsWith('recurring:') ? 'recurring:' + segmentId(id.slice(10), order.date) : id,
        ),
      })),
      ...incoming.dailyPlanOrders.map((order) => ({
        ...order,
        itemIds: order.itemIds.map(orderId),
      })),
    ],
    holidayOverrides: [...current.holidayOverrides.filter(outside), ...incoming.holidayOverrides],
  });
}
