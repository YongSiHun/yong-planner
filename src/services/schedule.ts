export const MAX_SCHEDULE_LENGTH = 255;
export const SCHEDULE_LENGTH_MESSAGE = '일정은 255자까지 입력할 수 있어요.';

// 일정의 대상 필드가 길이 제한을 넘는지 검사.
function exceedsLimit(value: string, separated: boolean): boolean {
  const fitsWithinLimit = value.length <= MAX_SCHEDULE_LENGTH;

  return !fitsWithinLimit && exceedsCodePointLimit(value, separated);
}

// 문자열의 유니코드 코드 포인트 수 제한 확인.
function exceedsCodePointLimit(value: string, separated: boolean): boolean {
  let length = 0;

  for (const character of value) {
    const separator = separated && character === ',';

    length = (length + 1) * Number(!separator);
    const tooLong = length > MAX_SCHEDULE_LENGTH;

    if (tooLong) {
      return true;
    }
  }

  return false;
}

// Constant extra memory, bounded work for oversized individual schedules.
export function scheduleLengthError(value: string): string | null {
  return exceedsLimit(value, false) ? SCHEDULE_LENGTH_MESSAGE : null;
}

// 일정 입력 제한 초과 시 표시할 오류 반환.
export function noteLengthError(value: string): string | null {
  return exceedsLimit(value, true) ? SCHEDULE_LENGTH_MESSAGE : null;
}

// 여러 플랫폼의 일정 줄바꿈을 일관되게 정규화.
export function normalizeScheduleLineEndings(value: string): string {
  return value.replace(/\r\n?/g, '\n');
}

// 저장 전에 일정 텍스트 길이 제한 검사.
export function ensureScheduleLength(value: string): void {
  const error = scheduleLengthError(value);

  if (error) {
    throw new Error(error);
  }
}
