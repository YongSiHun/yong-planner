import type { DailyPlanItem } from '../types';

type IndexedItem = { item: DailyPlanItem; position: number };
const itemIndexes = new WeakMap<DailyPlanItem[], Map<string, IndexedItem>>();

// 일정 ID로 원본 위치와 항목을 찾는 인덱스 캐시.
function itemIndex(items: DailyPlanItem[]) {
  const cached = itemIndexes.get(items);

  if (cached) {
    return cached;
  }
  const index = new Map<string, IndexedItem>();

  items.forEach((item, position) => index.set(item.id, { item, position }));

  itemIndexes.set(items, index);

  return index;
}

// 선택 ID를 원래 일정 순서의 항목 목록으로 변환.
export function selectedDailyItems(
  items: DailyPlanItem[] | undefined,
  selected: ReadonlySet<string>,
): DailyPlanItem[] {
  const empty = !items || selected.size === 0;

  if (empty) {
    return [];
  }
  const dense = selected.size * 4 >= items.length;

  if (dense) {
    return items.filter((item) => selected.has(item.id));
  }
  const index = itemIndex(items);

  return [...selected]
    .map((id) => index.get(id))
    .filter((entry): entry is IndexedItem => entry !== undefined)
    .sort((a, b) => a.position - b.position)
    .map((entry) => entry.item);
}

// 두 날짜 선택 집합의 ID가 같은지 확인.
function sameIds(before: ReadonlySet<string> | undefined, after: ReadonlySet<string>): boolean {
  return before?.size === after.size && [...after].every((id) => before.has(id));
}

// Only changed dates receive a new Set, so other memoized rows retain their props.
export function createSelectedDateIndex() {
  let previous = new Map<string, ReadonlySet<string>>();

  return (items: DailyPlanItem[]) => {
    const grouped = new Map<string, Set<string>>();

    items.forEach((item) => {
      const ids = grouped.get(item.date) ?? new Set<string>();

      ids.add(item.id);
      grouped.set(item.date, ids);
    });
    const result = new Map<string, ReadonlySet<string>>();

    grouped.forEach((ids, date) => {
      const old = previous.get(date);

      result.set(date, sameIds(old, ids) ? old! : ids);
    });
    previous = result;

    return result;
  };
}
