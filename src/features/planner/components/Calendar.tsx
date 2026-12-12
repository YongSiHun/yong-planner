import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button, Label, showToast, useTheme } from '../../../components/ui';
import type { HolidayService } from '../../../services/holiday';
import { usePlanner } from '../../../stores/planner';
import {
  monthDates,
  monthLabel,
  safeShiftMonth,
  today,
  weekday,
  weekdays,
} from '../../../utils/date';
import { useHolidays } from '../hooks/useHolidays';
import { hasPlansForDate } from '../services/plans';
import { getDateColor } from '../services/presentation';
import * as styles from './Calendar.styles';

interface CalendarProps {
  selected: string;
  onSelect(date: string): void;
  minimum?: string;
  maximum?: string;
}
interface CalendarCellProps extends CalendarProps {
  date: string | null;
  index: number;
  holidays: HolidayService;
}

// 달력의 요일 머리글 표시.
function WeekdayHeading({ day }: { day: number }) {
  const theme = useTheme();
  const weekendColors: Record<number, string> = { 0: theme.red, 6: theme.blue };
  const color = weekendColors[day] ?? theme.muted;

  return (
    <View style={styles.weekdayHeadingViewStyle}>
      <Label style={styles.weekdayHeadingLabelStyle(color)}>{weekdays[day]}</Label>
    </View>
  );
}

// 날짜·휴일·일정 여부와 선택 상태 표시.
function CalendarDate({
  date,
  selected,
  holidays,
  minimum,
  maximum,
  onSelect,
}: Omit<CalendarCellProps, 'index' | 'date'> & { date: string }) {
  const theme = useTheme();
  const holidayName = holidays.getHolidayName(date);
  const isHoliday = holidayName !== null;
  const isToday = date === today();
  const hasPlan = usePlanner((state) => hasPlansForDate(state.data, date, holidays));
  const holidayDescription = isHoliday ? ', ' + holidayName : '';
  const planDescription = hasPlan ? ', 일정 있음' : '';
  const color = getDateColor(date, isHoliday, theme, theme.text);

  return (
    <View style={styles.calendarDateViewStyle}>
      <Button
        title={String(Number(date.slice(8)))}
        accessibilityLabel={date + holidayDescription + planDescription}
        textColor={color}
        selected={date === selected}
        disabled={!isSelectableDate(date, minimum, maximum)}
        onPress={() => onSelect(date)}
        style={styles.calendarDateButtonStyle(isToday, theme)}
      />

      {hasPlan ? <View pointerEvents="none" style={styles.calendarDateViewStyle2(theme)} /> : null}
    </View>
  );
}

// 날짜가 있으면 버튼, 빈칸이면 여백을 표시.
function CalendarCell({ date, index, ...props }: CalendarCellProps) {
  const hasDate = date !== null;

  if (!hasDate) {
    return <View key={'blank-' + index} style={styles.calendarCellViewStyle} />;
  }

  return <CalendarDate date={date} {...props} />;
}

// 날짜가 선택 가능한 기간 안에 있는지 확인.
function isSelectableDate(date: string, minimum?: string, maximum?: string) {
  return date >= (minimum ?? '0001-01-01') && date <= (maximum ?? '9999-12-31');
}

// 선택할 월의 달력과 오늘 버튼 표시.
export function Calendar({ selected, minimum, maximum, onSelect }: CalendarProps) {
  const [month, setMonth] = useState(selected);
  const holidays = useHolidays();
  const dates = useMemo(() => monthDates(month), [month]);
  const weeks = useMemo(() => {
    const offset = weekday(dates[0]!);
    const count = Math.ceil((offset + dates.length) / 7);

    return Array.from({ length: count }, (_, week) =>
      Array.from({ length: 7 }, (_, day) => dates[week * 7 + day - offset] ?? null),
    );
  }, [dates]);

  // 이전 달이나 다음 달을 달력에 표시.
  function handleMonthChange(amount: number) {
    const next = safeShiftMonth(month, amount);

    if (!next) {
      showToast('연도는 1~9999 범위에서 이동할 수 있어요.');

      return;
    }
    setMonth(next);
  }

  const currentDate = today();

  return (
    <View>
      <View style={styles.calendarViewStyle}>
        <Button title="이전 달" onPress={() => handleMonthChange(-1)} />
        <Label>{monthLabel(month)}</Label>
        <Button title="다음 달" onPress={() => handleMonthChange(1)} />
      </View>

      <View style={styles.calendarViewStyle2}>
        {weekdays.map((label, day) => (
          <WeekdayHeading key={label} day={day} />
        ))}
      </View>

      {weeks.map((week, row) => (
        <View key={row} style={styles.calendarViewStyle2}>
          {week.map((date, index) => (
            <CalendarCell
              key={date ?? index}
              date={date}
              index={index}
              selected={selected}
              minimum={minimum}
              maximum={maximum}
              onSelect={onSelect}
              holidays={holidays}
            />
          ))}
        </View>
      ))}

      <Button
        title="오늘"
        disabled={!isSelectableDate(currentDate, minimum, maximum)}
        onPress={() => onSelect(currentDate)}
      />
    </View>
  );
}
