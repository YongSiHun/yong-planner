import { addDays } from 'date-fns';
import type { HolidayService } from '../../../services/holiday';
import { dateKey, parseDate } from '../../../utils/date';
import { plansForDate } from '../../planner/services/plans';
import { displayPlanEntry, formatScheduleContent } from '../../planner/services/time';
import type { DailyPlanItem, PlannerData } from '../../planner/types';
import type { NotificationPlan, NotificationPreferences, PlannedNotification } from '../types';

export const NOTIFICATION_PREFIX = 'yong-planner:';
export const MAX_PENDING_NOTIFICATIONS = 60;
const SUMMARY_DAYS = 7;

// 일정 ID를 기기 예약에 쓸 식별자로 변환.
export function alarmScheduleKey(id: string) {
  const key = 'daily:' + id;

  try {
    return encodeURIComponent(key);
  } catch {
    // Legacy backups can contain lone UTF-16 surrogates. Their escape is distinct from URI escapes.
    return key
      .split(/([\ud800-\udfff])/u)
      .map((part, index) =>
        index % 2 === 0 ? encodeURIComponent(part) : '%u' + part.charCodeAt(0).toString(16),
      )
      .join('');
  }
}

// 기준일에서 날짜 간격을 적용.
function dateAtOffset(now: Date, offset: number): string | null {
  const date = addDays(now, offset);
  const supported = date.getFullYear() >= 1 && date.getFullYear() <= 9999;

  return supported ? dateKey(date) : null;
}

// 일정 요약을 예약할 날짜 목록 산출.
function datesAhead(now: Date, count: number): string[] {
  return Array.from({ length: count }, (_, offset) => dateAtOffset(now, offset)).filter(
    (date): date is string => date !== null,
  );
}

// 해당 날짜의 일정 요약 생성.
function summaryForDate(
  data: PlannerData,
  date: string,
  holidays: HolidayService,
  at: number | null,
): PlannedNotification {
  const lines = plansForDate(data, date, holidays)
    .filter((item) => item.content.trim())
    .map((item) => {
      const alarmMark = item.alarm ? '⏰ ' : '';

      return alarmMark + displayPlanEntry(item, data.settings.timeFormat);
    });
  const body = lines.length > 0 ? lines.join(', ') : '등록된 일정이 없어요.';

  return {
    id: NOTIFICATION_PREFIX + 'summary:' + date,
    kind: 'summary',
    hasSchedules: lines.length > 0,
    date,
    title: date + ' 일정',
    body: body.slice(0, 3000),
    at,
  };
}

// 시간이 지정된 일정의 알람 계획 생성.
function alarmForItem(item: DailyPlanItem, data: PlannerData): PlannedNotification | null {
  const hasTime = item.alarm === true && Boolean(item.time) && item.content.trim().length > 0;

  if (!hasTime) {
    return null;
  }
  const [hour, minute] = item.time!.split(':').map(Number);
  const at = parseDate(item.date);

  at.setHours(hour!, minute!, 0, 0);

  return {
    id: NOTIFICATION_PREFIX + 'alarm:' + item.date + ':' + alarmScheduleKey(item.id),
    kind: 'alarm',
    date: item.date,
    title: '일정 알람',
    body: formatScheduleContent(item.content, item.time, data.settings.timeFormat),
    at: at.getTime(),
  };
}

// 대상 기간의 일정 알람 목록 계산.
function futureAlarms(data: PlannerData, now: Date): PlannedNotification[] {
  // Just daily items can carry an alarm. Summaries still expand and order recurring plans.
  const today = dateKey(now);

  return data.dailyPlanItems
    .filter((item) => item.alarm && item.date >= today)
    .map((item) => alarmForItem(item, data))
    .filter((item): item is PlannedNotification => item !== null && item.at! > now.getTime())
    .sort((a, b) => a.at! - b.at! || a.id.localeCompare(b.id));
}

// 대상 기간의 날짜별 요약 알림 생성.
function futureSummaries(
  data: PlannerData,
  now: Date,
  holidays: HolidayService,
): PlannedNotification[] {
  return datesAhead(now, SUMMARY_DAYS + 1)
    .slice(1)
    .map((date) => {
      const at = parseDate(date);

      at.setHours(0, 0, 0, 0);

      return summaryForDate(data, date, holidays, at.getTime());
    });
}
// 기기 한도와 사용자 설정을 적용해 알림 계획 구성.
export function buildNotificationPlan(
  data: PlannerData,
  preferences: NotificationPreferences,
  now: Date,
  holidays: HolidayService,
): NotificationPlan {
  const showSummary = preferences.summary;
  const summaries = showSummary ? futureSummaries(data, now, holidays) : [];
  const alarms = preferences.alarms ? futureAlarms(data, now) : [];
  const available = MAX_PENDING_NOTIFICATIONS - summaries.length;

  return {
    summary: showSummary ? summaryForDate(data, dateKey(now), holidays, null) : null,
    pending: [...summaries, ...alarms.slice(0, available)].sort((a, b) => a.at! - b.at!),
    truncated: alarms.length > available,
    unscheduledAlarms: Math.max(0, alarms.length - available),
  };
}
