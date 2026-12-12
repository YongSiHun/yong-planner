import { View } from 'react-native';
import { Button, Label, styles as layoutStyles } from '../../../components/ui';
import type { RecurringPlan } from '../../planner/types';
import { type ChangePlan, type CalendarField } from '../types';

// 반복 일정 시작일·종료일 선택 동작 표시.
export function DateFields({
  plan,
  onChange,
  onSelect,
  disabled,
}: {
  plan: RecurringPlan;
  onChange: ChangePlan;
  onSelect(field: CalendarField): void;
  disabled: boolean;
}) {
  const hasEndDate = plan.endDate !== null;
  const endDateTitle = hasEndDate ? plan.endDate + ' ▾' : '종료일 선택';

  return (
    <>
      <Label>시작일</Label>
      <Button
        style={layoutStyles.textAction}
        title={plan.startDate + ' ▾'}
        disabled={disabled}
        onPress={() => onSelect('startDate')}
      />

      <Label>종료일 (선택)</Label>
      <View style={layoutStyles.row}>
        <Button title={endDateTitle} disabled={disabled} onPress={() => onSelect('endDate')} />
        <Button
          title="종료일 없음"
          disabled={disabled}
          selected={!hasEndDate}
          onPress={() => onChange({ endDate: null })}
        />
      </View>
    </>
  );
}
