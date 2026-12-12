import { hasCopyConflict } from './copyTargets';
import type { PlannerData } from '../types';
import { dailyNoteItems, mergeNoteOrder } from './note';

// 하루 일정 한 개를 표시 순서에서 이동.
export function moveDailyNote(
  data: PlannerData,
  date: string,
  from: number,
  boundary: number,
): PlannerData {
  const items = [...dailyNoteItems(data, date)];
  const valid = validPosition(from, items.length - 1) && validPosition(boundary, items.length);

  if (!valid) {
    return data;
  }
  const destination = boundary - Number(boundary > from);
  const unchanged = from === destination;

  if (unchanged) {
    return data;
  }
  const moved = items.splice(from, 1)[0]!;

  items.splice(destination, 0, moved);
  const existing = data.dailyPlanOrders.find((order) => order.date === date);
  const itemIds = mergeNoteOrder(
    existing?.itemIds ?? [],
    items.map((item) => 'daily:' + item.id),
  );

  return {
    ...data,
    dailyPlanOrders: [
      ...data.dailyPlanOrders.filter((order) => order.date !== date),
      { date, itemIds },
    ],
  };
}

// 선택한 일정 묶음을 순서를 보존해 이동.
export function moveSelectedNotes(
  data: PlannerData,
  selected: ReadonlySet<string>,
  date: string,
  boundary?: number,
): PlannerData {
  const sources = data.dailyPlanItems.filter((item) => selected.has(item.id));
  const incoming = new Set(sources.filter((item) => item.date !== date).map((item) => item.id));

  validateMoveDestination(data, incoming, date);
  const dates = [...new Set(sources.map((item) => item.date))].sort();
  const block = dates.flatMap((source) =>
    dailyNoteItems(data, source).filter((item) => selected.has(item.id)),
  );
  const current = dailyNoteItems(data, date);
  const position = boundary ?? current.length;
  const valid = validPosition(position, current.length);

  if (!valid) {
    return data;
  }
  const remaining = current.filter((item) => !selected.has(item.id));
  const insertion = current.slice(0, position).filter((item) => !selected.has(item.id)).length;

  remaining.splice(insertion, 0, ...block);
  const unchanged = incoming.size === 0 && remaining.every((item, i) => item.id === current[i]?.id);

  if (unchanged) {
    return data;
  }

  return applyGroupMove(
    data,
    date,
    incoming,
    remaining.map((item) => 'daily:' + item.id),
    dates,
  );
}

// 드롭 날짜와 삽입 경계의 유효성을 검증.
function validateMoveDestination(data: PlannerData, incoming: ReadonlySet<string>, date: string) {
  const conflict = incoming.size > 0 && hasCopyConflict(data, incoming, date);

  if (conflict) {
    throw new Error('이미 같은 일정이 있는 날짜에는 이동할 수 없어요.');
  }
}

// 이동한 일정과 날짜별 표시 순서를 스냅샷에 적용.
function applyGroupMove(
  data: PlannerData,
  date: string,
  incoming: ReadonlySet<string>,
  orderedIds: string[],
  dates: string[],
): PlannerData {
  const order = data.dailyPlanOrders.find((row) => row.date === date);
  const itemIds = mergeNoteOrder(order?.itemIds ?? [], orderedIds);
  const removed = new Set([...incoming].map((id) => 'daily:' + id));

  return {
    ...data,
    dailyPlanItems: incoming.size
      ? data.dailyPlanItems.map((item) => (incoming.has(item.id) ? { ...item, date } : item))
      : data.dailyPlanItems,
    dailyPlanOrders: [
      ...data.dailyPlanOrders
        .filter((row) => row.date !== date)
        .map((row) =>
          dates.includes(row.date)
            ? { ...row, itemIds: row.itemIds.filter((id) => !removed.has(id)) }
            : row,
        ),
      { date, itemIds },
    ],
  };
}

// 순서 인덱스가 허용 범위에 있는지 확인.
function validPosition(value: number, maximum: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= maximum;
}
