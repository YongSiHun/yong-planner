import { noteEditParts } from './noteText';

// 저장된 일정의 활성 편집 항목과 초깃값 구성.
export function initialScheduleEdit(
  note: string,
  times: readonly (string | null)[],
  index?: number,
  slot?: number,
) {
  const parts = noteEditParts(note, times);
  const active = Math.max(0, Math.min(slot ?? index ?? parts.length, parts.length));
  const inserting = slot !== undefined || active === parts.length;

  if (inserting) {
    parts.splice(active, 0, '');
  }
  const text = parts[active] ?? '';

  return { parts, active, text, inserting };
}

// Separator padding belongs to the editor display, not the stored schedule content.
export function scheduleEditorValue(text: string, split: boolean): string {
  return split ? text.replace(/,[ \t]*/g, ',') : text;
}
