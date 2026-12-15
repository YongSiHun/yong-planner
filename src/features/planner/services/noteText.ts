import { noteLengthError, scheduleLengthError } from '../../../services/schedule';
import { parseScheduleTimePrefix } from './time';

export const NOTE_SEPARATOR = ',';

// 공백·빈 구간 보존: 구분자 삭제 시 원문 병합.
export function splitNote(text: string): string[] {
  const isEmpty = text.length === 0;

  return isEmpty ? [] : text.split(NOTE_SEPARATOR);
}

// 쉼표로 나뉜 일정 내용의 항목별 길이 확인.
export function dailyNoteLengthError(text: string): string | null {
  const error = noteLengthError(text);

  if (error) {
    const oversized = splitNote(text).some((part) =>
      scheduleLengthError(parseScheduleTimePrefix(part).content),
    );

    return oversized ? error : null;
  }

  return null;
}

// 저장된 시간과 내용으로 편집할 텍스트 구성.
export function noteEditParts(note: string, times: readonly (string | null)[]): string[] {
  const parts = splitNote(note);
  const limit = Math.min(parts.length, times.length);

  for (let index = 0; index < limit; index++) {
    const time = times[index];
    const content = parts[index]!;
    const needsPrefix = time && parseScheduleTimePrefix(content).time === undefined;

    if (needsPrefix) {
      parts[index] = time + ' ' + content;
    }
  }

  return parts;
}

export function noteEditText(note: string, times: readonly (string | null)[]) {
  return noteEditParts(note, times).join(NOTE_SEPARATOR);
}
