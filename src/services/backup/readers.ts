import { parseDate, validTime } from '../../utils/date';

type BackupRecord = Record<string, unknown>;

// 검증 실패: 즉시 중단.
export function ensureValid(isValid: boolean, message: string): asserts isValid {
  if (isValid) {
    return;
  }

  throw new Error(message);
}

// 입력값이 백업에 사용할 객체인지 확인.
export function readRecord(value: unknown): BackupRecord {
  const isRecord = value !== null && typeof value === 'object' && !Array.isArray(value);

  ensureValid(isRecord, '백업 객체가 올바르지 않습니다.');

  return value as BackupRecord;
}

// 백업 값이 문자열인지 확인.
export function readText(value: unknown): string {
  const isText = typeof value === 'string';

  ensureValid(isText, '문자열 필드가 올바르지 않습니다.');

  return value;
}

// 일정 입력이 비어 있지 않은 문자열인지 확인.
export function readTitle(value: unknown): string {
  const title = readText(value);
  const hasTitle = title.trim().length > 0;

  ensureValid(hasTitle, '일정 제목이 비어 있습니다.');

  return title;
}

// 백업 식별자의 길이 범위를 확인.
export function readIdentifier(value: unknown): string {
  const identifier = readText(value);
  const hasValidLength = identifier.length > 0 && identifier.length <= 200;

  ensureValid(hasValidLength, 'ID가 올바르지 않습니다.');

  return identifier;
}

// 백업 값이 올바른 날짜 문자열인지 검증.
export function readDate(value: unknown): string {
  const date = readText(value);

  parseDate(date);

  return date;
}

// 백업 값이 해석 가능한 시각인지 검증.
export function readTimestamp(value: unknown): string {
  const timestamp = readText(value);
  const isTimestamp = Number.isFinite(Date.parse(timestamp));

  ensureValid(isTimestamp, '생성 시간이 올바르지 않습니다.');

  return timestamp;
}

// 작성 시각이 날짜로 시작하는 형식인지 확인.
export function readCreatedAt(value: unknown): string {
  const timestamp = readTimestamp(value);
  const hasDatePrefix = /^\d{4}-\d{2}-\d{2}T/.test(timestamp);

  ensureValid(hasDatePrefix, '작성 시간이 올바르지 않습니다.');

  return timestamp;
}

// 빈 시간 또는 유효한 시각 문자열 허용.
export function readTime(value: unknown): string | null {
  const isValidTime = validTime(value);

  ensureValid(isValidTime, '시간이 올바르지 않습니다.');

  return value;
}

// 배열 유형과 최대 항목 수를 검증.
export function readArray(value: unknown): unknown[] {
  const isArray = Array.isArray(value);

  ensureValid(isArray, '배열이 올바르지 않습니다.');

  const hasValidLength = value.length <= 500000;

  ensureValid(hasValidLength, '배열이 너무 큽니다.');

  return value;
}

// 식별자가 중복되지 않았는지 검사.
export function ensureUnique(values: string[]): void {
  const isUnique = new Set(values).size === values.length;

  ensureValid(isUnique, '중복된 식별자가 있습니다.');
}

// 검증한 목록에서 중복 식별자 차단.
export function readUniqueList<T>(
  value: unknown,
  parse: (item: unknown) => T,
  key: (item: T) => string,
): T[] {
  const ids = new Set<string>();

  return readArray(value).map((value) => {
    const item = parse(value);
    const id = key(item);

    ensureValid(!ids.has(id), '중복된 식별자가 있습니다.');
    ids.add(id);

    return item;
  });
}

// 생략 또는 비어 있는 값을 허용하는 시간 읽기.
export function readOptionalTime(value: unknown): string | null | undefined {
  const isMissing = value === undefined;

  if (isMissing) {
    return undefined;
  }

  return readTime(value);
}
