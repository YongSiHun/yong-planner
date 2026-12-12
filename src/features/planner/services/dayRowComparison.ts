import type { DayRowProps } from '../types/presentation';

// 화면에 영향을 주는 항목 필드만 비교.
function sameItems<T>(before: T[], after: T[], keys: (keyof T)[]): boolean {
  return (
    before === after ||
    (before.length === after.length &&
      before.every((item, index) => keys.every((key) => item[key] === after[index]![key])))
  );
}

const VALUE_KEYS = [
  'date',
  'note',
  'timeFormat',
  'selectedIds',
  'selecting',
  'copying',
  'copyTarget',
  'copySourceDate',
  'onCopyDate',
  'onSelect',
  'onOutsidePress',
  'onChipScrollLock',
  'dropLayout',
  'holidayName',
  'isToday',
  'isEditing',
  'onEdit',
  'onFinish',
  'onMeasure',
  'onInputFocus',
  'onInputLayout',
] as const;

// 날짜 행을 다시 렌더할 변경이 있는지 확인.
export function areDayRowsEqual(before: DayRowProps, after: DayRowProps): boolean {
  const sameValues = VALUE_KEYS.every((key) => before[key] === after[key]);
  const sameRecurring = sameItems(before.recurring, after.recurring, [
    'id',
    'sourceId',
    'content',
    'time',
  ]);
  const sameExceptions = sameItems(before.exceptions, after.exceptions, [
    'recurringPlanId',
    'date',
    'cancelled',
    'title',
    'time',
  ]);

  const sameNoteIds =
    before.noteIds.length === after.noteIds.length &&
    before.noteIds.every(
      (id, index) =>
        id === after.noteIds[index] &&
        before.noteTimes[index] === after.noteTimes[index] &&
        before.noteImportant?.[index] === after.noteImportant?.[index] &&
        before.noteAlarms?.[index] === after.noteAlarms?.[index],
    );

  return sameValues && sameRecurring && sameExceptions && sameNoteIds;
}
