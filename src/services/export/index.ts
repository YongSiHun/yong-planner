import { plansForDate } from '../../features/planner/services/plans';
import { displayPlanEntry } from '../../features/planner/services/time';
import type { PlannerData } from '../../features/planner/types';
import { monthDates, monthLabel, weekday, weekdays } from '../../utils/date';
import type { HolidayService } from '../holiday';
import { wrapText } from './text';
export { displayWidth, graphemes, wrapText } from './text';

// 한 날짜의 일정과 공휴일을 내보낼 문구로 변환.
function dayContent(data: PlannerData, date: string, holidays: HolidayService): string {
  return plansForDate(data, date, holidays)
    .map((entry) => displayPlanEntry(entry, data.settings.timeFormat ?? '24h'))
    .join(', ');
}

// 월 일정의 줄바꿈을 적용한 텍스트 생성.
export function monthTxt(
  data: PlannerData,
  month: string,
  holidays: HolidayService,
  columns = 72,
): string {
  return (
    monthLabel(month) +
    '\n\n' +
    monthDates(month)
      .map((date) =>
        wrapText(
          dayContent(data, date, holidays),
          Number(date.slice(8)) + weekdays[weekday(date)]! + ' ',
          columns,
        ),
      )
      .join('\n\n')
  );
}
