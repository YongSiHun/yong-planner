import type { DailyPlanItem, DailyPlanOrder } from '../../features/planner/types';
import {
  readOptionalTime,
  readRecord,
  readIdentifier,
  readDate,
  readText,
  readCreatedAt,
  ensureValid,
  readArray,
  ensureUnique,
} from './readers';

// 일정 백업의 생략 가능한 시간을 검증.
function optionalDailyTime(value: unknown): { time?: string | null } {
  const time = readOptionalTime(value);

  return time === undefined ? {} : { time };
}

// 일반 일정 백업 행을 일정 모델로 검증.
export function readDailyItem(value: unknown): DailyPlanItem {
  const item = readRecord(value);

  return {
    id: readIdentifier(item.id),
    date: readDate(item.date),
    content: readText(item.content),
    createdAt: readCreatedAt(item.createdAt),
    ...optionalDailyTime(item.time),
    ...optionalDailyImportance(item.important),
    ...optionalDailyAlarm(item.alarm),
  };
}

// 표시 순서에 허용된 일정 식별자 확인.
function readOrderIdentifier(value: unknown): string {
  const identifier = readText(value);
  const isOrderIdentifier = /^(daily|recurring):.+$/.test(identifier);

  ensureValid(isOrderIdentifier, '정렬 데이터가 올바르지 않습니다.');

  return identifier;
}

// 일정 순서의 날짜와 ID 목록 검증.
export function readOrder(value: unknown): DailyPlanOrder {
  const order = readRecord(value);
  const itemIds = readArray(order.itemIds).map(readOrderIdentifier);

  ensureUnique(itemIds);

  return { date: readDate(order.date), itemIds };
}

// 일정 중요 여부가 있으면 불리언으로 검증.
function optionalDailyImportance(value: unknown): { important?: boolean } {
  const omitted = value === undefined;

  if (omitted) {
    return {};
  }
  const valid = typeof value === 'boolean';

  ensureValid(valid, '중요 일정 값이 올바르지 않습니다.');

  return value ? { important: true } : {};
}

// 일정 알람이 유효한 시간과 함께 저장됐는지 확인.
function optionalDailyAlarm(value: unknown): { alarm?: boolean } {
  const omitted = value === undefined;

  if (omitted) {
    return {};
  }
  ensureValid(typeof value === 'boolean', '알람 값이 올바르지 않습니다.');

  return value ? { alarm: true } : {};
}
