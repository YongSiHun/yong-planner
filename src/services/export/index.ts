import { plansForDate } from '../../features/planner/services/plans';
import { displayPlanEntry } from '../../features/planner/services/time';
import type { PlannerData } from '../../features/planner/types';
import { monthDates, monthLabel, weekday, weekdays } from '../../utils/date';
import type { HolidayService } from '../holiday';
import { csvCell, wrapText } from './text';
export { csvCell, displayWidth, graphemes, wrapText } from './text';

function dayContent(data: PlannerData, date: string, holidays: HolidayService): string {
  return plansForDate(data, date, holidays)
    .map((entry) => displayPlanEntry(entry, data.settings.timeFormat ?? '24h'))
    .join(', ');
}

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
export function monthCsv(data: PlannerData, month: string, holidays: HolidayService): string {
  return (
    '\uFEFFdate,weekday,content\r\n' +
    monthDates(month)
      .map((date) =>
        [date, weekdays[weekday(date)], csvCell(dayContent(data, date, holidays))].join(','),
      )
      .join('\r\n')
  );
}
