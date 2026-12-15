import { selectedDailyItems } from './selectionProjection';
import { parseDate } from '../../../utils/date';
import type { PlannerData } from '../types';
import { dailyNoteItems } from './note';
import { COPY_DUPLICATE_MESSAGE, copyConflictChecker } from './copyTargets';

// 선택 일정과 연결된 표시 순서 제거.
export function deleteSelectedNotes(data: PlannerData, ids: ReadonlySet<string>): PlannerData {
  const items = data.dailyPlanItems.filter((item) => !ids.has(item.id));
  const isUnchanged = items.length === data.dailyPlanItems.length;

  if (isUnchanged) {
    return data;
  }
  const orderIds = new Set([...ids].map((id) => 'daily:' + id));

  return {
    ...data,
    dailyPlanItems: items,
    dailyPlanOrders: data.dailyPlanOrders.map((order) => removeOrderIds(order, orderIds)),
  };
}

// 새 ID를 발급해 선택 일정을 대상 날짜에 복제.
export function copyNotesToDates(
  data: PlannerData,
  ids: ReadonlySet<string>,
  dates: string[],
  createId: () => string,
  cutting = false,
): PlannerData {
  const { sources } = orderedSelection(data, ids);
  const targets = [...new Set(dates)];

  targets.forEach(parseDate);
  const conflict = targets.some(copyConflictChecker(data, ids));

  if (conflict) {
    throw new Error(COPY_DUPLICATE_MESSAGE);
  }
  let sequence = data.dailyPlanItems.reduce(
    (latest, item) => Math.max(latest, Date.parse(item.createdAt)),
    Date.now(),
  );
  const copies = targets.flatMap((date, index) =>
    sources.map((source) => ({
      ...source,
      id: cutting && index === 0 ? source.id : createId(),
      date,
      createdAt: new Date(++sequence).toISOString(),
    })),
  );

  const noCopies = copies.length === 0;

  if (noCopies) {
    return data;
  }
  const base = cutting ? deleteSelectedNotes(data, ids) : data;
  const addedByDate = new Map<string, string[]>();

  copies.forEach((item) => {
    const ids = addedByDate.get(item.date) ?? [];

    ids.push('daily:' + item.id);
    addedByDate.set(item.date, ids);
  });
  const ordersByDate = new Map(base.dailyPlanOrders.map((order) => [order.date, order]));
  const orders = [...addedByDate].map(([date, ids]) => {
    const existing = ordersByDate.get(date);
    const itemIds = existing?.itemIds ?? [];
    const orderedIds = new Set(itemIds);
    const missingIds = dailyNoteItems(base, date)
      .map((note) => 'daily:' + note.id)
      .filter((id) => !orderedIds.has(id));

    return { date, itemIds: [...itemIds, ...missingIds, ...ids] };
  });

  return {
    ...data,
    dailyPlanItems: [...base.dailyPlanItems, ...copies],
    dailyPlanOrders: [
      ...base.dailyPlanOrders.filter((order) => !addedByDate.has(order.date)),
      ...orders,
    ],
  };
}

// 날짜별 표시 순서에서 삭제 ID 제거.
function removeOrderIds(order: PlannerData['dailyPlanOrders'][number], ids: ReadonlySet<string>) {
  const itemIds = order.itemIds.filter((id) => !ids.has(id));
  const unchanged = itemIds.length === order.itemIds.length;

  return unchanged ? order : { ...order, itemIds };
}

// 복사와 이동에 동일한 날짜 순서 및 사용자 지정 순서를 적용.
export function orderedSelection(data: PlannerData, ids: ReadonlySet<string>) {
  const items = selectedDailyItems(data.dailyPlanItems, ids);
  const dates = new Set(items.map((item) => item.date));
  const sources = [...dates]
    .sort()
    .flatMap((date) => dailyNoteItems(data, date).filter((item) => ids.has(item.id)));

  return { dates, sources };
}
