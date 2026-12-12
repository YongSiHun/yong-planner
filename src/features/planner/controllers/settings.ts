import { parseDate } from '../../../utils/date';
import { holidayNameError } from '../../settings/services/holidayValidation';
import { type PlannerData } from '../types';
import { updatePlanner } from './persistence';

// 플래너 테마 설정 저장.
export function setTheme(theme: PlannerData['settings']['theme']): void {
  updatePlanner((data) => ({ ...data, settings: { ...data.settings, theme } }), true);
}

// 일정 시간 표기 설정 저장.
export function setTimeFormat(
  timeFormat: NonNullable<PlannerData['settings']['timeFormat']>,
): void {
  updatePlanner((data) => ({ ...data, settings: { ...data.settings, timeFormat } }), true);
}

// 날짜의 사용자 휴일 설정 제거.
export function removeHolidayOverride(date: string): void {
  updatePlanner(
    (data) => ({
      ...data,
      holidayOverrides: data.holidayOverrides.filter((override) => override.date !== date),
    }),
    true,
  );
}

// 사용자 휴일을 검증하고 저장.
export function saveHolidayOverride(date: string, name: string): void {
  parseDate(date);
  const error = holidayNameError(name);

  if (error) {
    throw new Error(error);
  }
  updatePlanner(
    (data) => ({
      ...data,
      holidayOverrides: [
        ...data.holidayOverrides.filter((override) => override.date !== date),
        { date, name: name || null },
      ],
    }),
    true,
  );
}
