import { addDays, addMonths, format, getDaysInMonth } from 'date-fns';

export const weekdays = ['일', '월', '화', '수', '목', '금', '토'] as const;

// 변환한 날짜가 원래 연·월·일과 같은지 확인.
function matchesDateParts(date: Date, year: number, month: number, day: number): boolean {
  const isSupportedYear = year >= 1 && year <= 9999;
  const hasSameYear = date.getFullYear() === year;
  const hasSameMonth = date.getMonth() === month - 1;
  const hasSameDay = date.getDate() === day;

  return isSupportedYear && hasSameYear && hasSameMonth && hasSameDay;
}

// 현지 정오: 자정 시차 회피.
export function parseDate(value: string): Date {
  const hasDateFormat = /^\d{4}-\d{2}-\d{2}$/.test(value);

  if (!hasDateFormat) {
    throw new Error('날짜는 YYYY-MM-DD 형식이어야 합니다.');
  }

  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const result = new Date(2000, month - 1, day, 12);

  result.setFullYear(year);

  const isValidDate = matchesDateParts(result, year, month, day);

  if (!isValidDate) {
    throw new Error('유효하지 않은 날짜입니다.');
  }

  return result;
}

// Date를 플래너 날짜 키로 변환.
export function dateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

// 기기 기준 오늘의 날짜 키 반환.
export function today(): string {
  return dateKey(new Date());
}

// 연·월·일 범위를 확인해 날짜 키를 생성.
function validatedDateKey(date: Date): string {
  const supported = date.getFullYear() >= 1 && date.getFullYear() <= 9999;

  if (!supported) {
    throw new Error('연도는 1~9999 범위여야 합니다.');
  }
  const key = dateKey(date);

  parseDate(key);

  return key;
}

// 지정한 개월 수만큼 이동한 날짜 반환.
export function shiftMonth(date: string, months: number): string {
  return validatedDateKey(addMonths(parseDate(date), months));
}

// 지정한 달의 전체 날짜 키를 생성.
export function monthDates(date: string): string[] {
  const first = parseDate(date.slice(0, 7) + '-01');

  return Array.from({ length: getDaysInMonth(first) }, (_, index) =>
    dateKey(addDays(first, index)),
  );
}

// 날짜의 요일 번호 계산.
export function weekday(date: string): number {
  return parseDate(date).getDay();
}

// 표시할 연도와 월 문자열 구성.
export function monthLabel(date: string): string {
  const parsedDate = parseDate(date);

  return parsedDate.getFullYear() + '년 ' + (parsedDate.getMonth() + 1) + '월';
}

// 정해진 24시간제 형식의 저장 시간인지 확인.
export function validTime(value: unknown): value is string | null {
  const hasNoTime = value === null;

  if (hasNoTime) {
    return true;
  }

  const isText = typeof value === 'string';

  return isText && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

// 지원 범위를 벗어난 월 이동을 안전하게 처리.
export function safeShiftMonth(date: string, amount: number): string | null {
  try {
    return shiftMonth(date, amount);
  } catch {
    return null;
  }
}
