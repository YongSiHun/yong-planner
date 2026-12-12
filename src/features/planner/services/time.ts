import type { DailyPlanItem, PlanEntry, TimeFormat } from '../types';

// 저장된 시각을 12시간제 또는 24시간제로 표시.
export function formatScheduleTime(
  time: string | null | undefined,
  format: TimeFormat = '24h',
): string {
  const hasTime = Boolean(time);

  if (!hasTime) {
    return '';
  }
  const [hour, minute] = time!.split(':').map(Number) as [number, number];
  const minutes = minute === 0 ? '' : ' ' + minute + '분';

  return hourLabel(hour, format) + minutes;
}

// 시간제에 맞는 시와 오전·오후 표기 구성.
function hourLabel(hour: number, format: TimeFormat): string {
  const is24 = format === '24h';

  if (is24) {
    return hour + '시';
  }
  const period = hour < 12 ? '오전 ' : '오후 ';

  return period + (hour % 12 || 12) + '시';
}

// 시간 표시와 내용을 하나의 일정 문자열로 결합.
export function formatScheduleContent(
  content: string,
  time: string | null | undefined,
  format: TimeFormat = '24h',
): string {
  const label = formatScheduleTime(time, format);

  return label ? label + ' ' + content : content;
}

// 모달 미리보기에서는 빈 항목과 빈 줄을 제외하고 한 줄 간격으로 연결한다.
export function formatSchedulePreview(
  items: readonly Pick<DailyPlanItem, 'content' | 'time'>[],
  format: TimeFormat = '24h',
): string {
  return items
    .filter((item) => item.content.trim().length > 0)
    .flatMap((item) =>
      formatScheduleContent(item.content.trim(), item.time, format)
        .split(/\r\n?|\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
    )
    .join('\n');
}

// 날짜 목록에 표시할 일정 시간과 내용 구성.
export function displayPlanEntry(entry: PlanEntry, format: TimeFormat = '24h'): string {
  const rawPrefix = entry.time ? Number(entry.time.slice(0, 2)) + entry.time.slice(2) + ' ' : '';
  const hasLegacyPrefix =
    entry.kind === 'recurring' && rawPrefix.length > 0 && entry.content.startsWith(rawPrefix);
  const content = hasLegacyPrefix ? entry.content.slice(rawPrefix.length) : entry.content;

  return formatScheduleContent(content, entry.time, format);
}

// 시·분 입력을 제한 범위 안의 숫자로 변환.
function clockNumber(text: string, minimum: number, maximum: number): number | null {
  const value = Number(text);
  const valid = /^\d{1,2}$/.test(text) && value >= minimum && value <= maximum;

  return valid ? value : null;
}

// 12시간제 시각과 오전·오후를 24시간제 시로 변환.
function canonicalHour(text: string, period: 'am' | 'pm', format: TimeFormat): number | null {
  const is12 = format === '12h';
  const hour = clockNumber(text, is12 ? 1 : 0, is12 ? 12 : 23);
  const valid = hour !== null;

  if (!valid) {
    return null;
  }

  return is12 ? (hour % 12) + Number(period === 'pm') * 12 : hour;
}

// 시·분 필드로 저장할 시간 문자열 생성.
export function timeFromFields(
  hour: string,
  minute: string,
  period: 'am' | 'pm',
  format: TimeFormat,
): string | null {
  const hours = canonicalHour(hour, period, format);
  const minutes = clockNumber(minute, 0, 59);
  const valid = hours !== null && minutes !== null;

  if (!valid) {
    return null;
  }

  return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0');
}

// 일정 텍스트 앞에서 저장 가능한 시각 분리.
export function parseScheduleTimePrefix(text: string): { content: string; time?: string } {
  const match =
    /^(?:([01]?\d|2[0-3]):([0-5]?\d)|([01]?\d|2[0-3])시(?:\s*([0-5]?\d)분)?)\s+([\s\S]*\S[\s\S]*)$/.exec(
      text,
    );
  const hasTime = match !== null && !/^\d+분/.test(match[5]!);

  if (!hasTime) {
    return { content: text };
  }
  const hour = match[1] ?? match[3]!;
  const minute = match[2] ?? match[4] ?? '00';

  return { content: match[5]!, time: hour.padStart(2, '0') + ':' + minute.padStart(2, '0') };
}

// 시·분 필드 입력을 지정 범위로 제한.
export function boundedClockInput(
  text: string,
  previous: string,
  minimum: number,
  maximum: number,
): string {
  const empty = text === '';

  if (empty) {
    return '';
  }
  const integer = /^-?\d+$/.test(text);

  if (!integer) {
    return previous;
  }

  return String(Math.max(minimum, Math.min(maximum, Number(text))));
}
