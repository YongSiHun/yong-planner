import type { HolidayOverride, Settings } from '../../features/planner/types';
import { isMemoSort } from '../../features/notes/services/list';
import { readRecord, readDate, readTitle, ensureValid } from './readers';

export function readOverride(value: unknown): HolidayOverride {
  const override = readRecord(value);
  const isRemoved = override.name === null;

  return { date: readDate(override.date), name: isRemoved ? null : readTitle(override.name) };
}

export function readSettings(value: unknown): Settings {
  const settings = readRecord(value);
  const theme = settings.theme;
  const isTheme = theme === 'system' || theme === 'light' || theme === 'dark';

  ensureValid(isTheme, '테마가 올바르지 않습니다.');

  const timeFormat = readTimeFormat(settings.timeFormat);
  const memoSort = readMemoSort(settings.memoSort);

  return {
    theme,
    ...(timeFormat === undefined ? {} : { timeFormat }),
    ...(memoSort === undefined ? {} : { memoSort }),
  };
}

function readTimeFormat(value: unknown): Settings['timeFormat'] {
  const validFormat = value === undefined || value === '12h' || value === '24h';

  ensureValid(validFormat, '시간 표시 형식이 올바르지 않습니다.');

  return value;
}

function readMemoSort(value: unknown): Settings['memoSort'] {
  const valid = value === undefined || isMemoSort(value);

  ensureValid(valid, '메모 정렬 방식이 올바르지 않습니다.');

  return value;
}
