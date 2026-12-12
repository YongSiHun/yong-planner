import { View } from 'react-native';
import { Button, Label, styles as layoutStyles } from '../../../components/ui';
import { weekdays } from '../../../utils/date';
import type { RecurringPlan } from '../../planner/types';
import { toggleWeekday } from '../services/presentation';
import { type ChangePlan } from '../types';
import * as styles from './WeekdaySelector.styles';

const weekdayPresets = [
  { label: '매일', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: '평일', days: [1, 2, 3, 4, 5] },
  { label: '주말', days: [0, 6] },
];

// 반복 요일을 선택할 버튼과 선택 상태 표시.
export function WeekdaySelector({
  plan,
  onChange,
  disabled,
}: {
  plan: RecurringPlan;
  onChange: ChangePlan;
  disabled: boolean;
}) {
  const usesHolidaysOnly = plan.holidayPolicy === 'only';

  if (usesHolidaysOnly) {
    return null;
  }

  return (
    <>
      <Label>반복 요일</Label>
      <View style={layoutStyles.row}>
        {weekdayPresets.map((preset) => (
          <Button
            key={preset.label}
            title={preset.label}
            disabled={disabled}
            selected={
              preset.days.length === plan.weekdays.length &&
              preset.days.every((day) => plan.weekdays.includes(day))
            }
            onPress={() => onChange({ weekdays: preset.days })}
          />
        ))}
      </View>

      <View style={styles.weekdays}>
        {weekdays.map((label, day) => (
          <Button
            key={day}
            style={styles.weekday}
            title={label}
            disabled={disabled}
            selected={plan.weekdays.includes(day)}
            onPress={() => onChange({ weekdays: toggleWeekday(plan.weekdays, day) })}
          />
        ))}
      </View>
    </>
  );
}
