import Holidays from 'date-holidays';
import type { HolidayOverride } from '../../features/planner/types';

export interface HolidayService {
  isHoliday(date: string): boolean;
  getHolidayName(date: string): string | null;
}

// 지정한 연도의 공휴일 이름을 날짜에 매핑.
function collectYearHolidays(holidays: Holidays, year: string): Map<string, string> {
  const entries = new Map<string, string>();
  const publicHolidays = holidays
    .getHolidays(Number(year))
    .filter((holiday) => holiday.type === 'public');

  publicHolidays.forEach((holiday) => {
    const date = holiday.date.slice(0, 10);
    const previousName = entries.get(date);
    const name = previousName ? previousName + ' · ' + holiday.name : holiday.name;

    entries.set(date, name);
  });

  return entries;
}

// 기본 공휴일 캐시 공유; 사용자 수정 별도.
let holidays: Holidays | undefined;
const years = new Map<string, Map<string, string>>();

// 연도별 공휴일 조회 결과를 재사용.
function getYear(year: string): Map<string, string> {
  const cachedYear = years.get(year);
  const hasCachedYear = cachedYear !== undefined;

  if (hasCachedYear) {
    return cachedYear;
  }

  holidays ??= new Holidays('KR', {
    languages: 'ko',
    timezone: 'Asia/Seoul',
    types: ['public'],
  });
  const entries = collectYearHolidays(holidays, year);

  years.set(year, entries);
  const exceedsCacheLimit = years.size > 16;

  if (exceedsCacheLimit) {
    years.delete(years.keys().next().value!);
  }

  return entries;
}

// 기본 공휴일과 사용자 변경을 조회할 서비스 생성.
export function createHolidayService(overrides: HolidayOverride[] = []): HolidayService {
  const customHolidays = new Map(overrides.map((override) => [override.date, override.name]));

  // 날짜의 사용자 지정 또는 기본 공휴일 이름 반환.
  function getHolidayName(date: string): string | null {
    const hasOverride = customHolidays.has(date);

    if (hasOverride) {
      return customHolidays.get(date) ?? null;
    }

    return getYear(date.slice(0, 4)).get(date) ?? null;
  }

  return {
    getHolidayName,
    /* 지정한 날짜의 공휴일 여부 확인. */ isHoliday: (date) => getHolidayName(date) !== null,
  };
}
