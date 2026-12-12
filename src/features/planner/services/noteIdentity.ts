import type { DailyPlanItem } from '../types';

// 편집 전 내용과 대조해 일정 ID 및 메타데이터 유지.
export function preserveNoteItems(
  existing: DailyPlanItem[],
  contents: string[],
): (DailyPlanItem | undefined)[] {
  const before = existing.map((item) => item.content);
  const prefix = sharedPartPrefix(before, contents);
  const suffix = sharedPartSuffix(before, contents, prefix);

  return contents.map((_, index) =>
    existingNoteForIndex(existing, index, contents.length, prefix, suffix),
  );
}

// 앞부터 내용이 같은 일정 개수 계산.
function sharedPartPrefix(before: string[], after: string[]): number {
  let index = 0;
  const maximum = Math.min(before.length, after.length);

  while (index < maximum && before[index] === after[index]) {
    index++;
  }

  return index;
}

// 뒤부터 내용이 같은 일정 개수 계산.
function sharedPartSuffix(before: string[], after: string[], prefix: number): number {
  let length = 0;
  const maximum = Math.min(before.length, after.length) - prefix;

  while (
    length < maximum &&
    before[before.length - length - 1] === after[after.length - length - 1]
  ) {
    length++;
  }

  return length;
}

// 삽입과 삭제를 고려해 원래 저장된 일정 조회.
function existingNoteForIndex(
  existing: DailyPlanItem[],
  index: number,
  size: number,
  prefix: number,
  suffix: number,
): DailyPlanItem | undefined {
  const isPrefix = index < prefix;

  if (isPrefix) {
    return existing[index];
  }
  const isSuffix = index >= size - suffix;

  if (isSuffix) {
    return existing[existing.length - (size - index)];
  }
  const oldMiddleSize = existing.length - prefix - suffix;
  const canReuse = index - prefix < oldMiddleSize;

  return canReuse ? existing[index] : undefined;
}
