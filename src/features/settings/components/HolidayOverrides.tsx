import { buttonLabelSize } from '../../../components/ui/settings.styles';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Input, Label, design, report, useTheme } from '../../../components/ui';
import { Dialog } from '../../../components/ui/Dialog';
import { usePlanner } from '../../../stores/planner';
import { today } from '../../../utils/date';
import { usePlannerActions } from '../../planner/hooks/usePlannerActions';
import { holidayDateSelection, holidayNameError } from '../services/holidayValidation';
import { HolidayDateInput } from './HolidayDateInput';
import * as styles from './HolidayOverrides.styles';

// 수동 공휴일 추가와 삭제 화면 표시.
export function HolidayOverrides() {
  const theme = useTheme();
  const { saveHolidayOverride, removeHolidayOverride } = usePlannerActions();
  const overrides = usePlanner((state) => state.data.holidayOverrides);
  const [isEditorOpen, setEditorOpen] = useState(false);
  const [date, setDate] = useState(today);
  const [name, setName] = useState('');
  const validation = holidayDateSelection(date);
  const validationError = validation.error ?? holidayNameError(name);
  const invalid = validationError !== null;

  // 입력한 날짜와 이름을 확인하고 공휴일 저장.
  function handleSave() {
    if (invalid) {
      return;
    }
    try {
      saveHolidayOverride(validation.date!, name);
      setEditorOpen(false);
      setName('');
    } catch (error) {
      report(error);
    }
  }

  return (
    <View style={styles.section}>
      <Label style={styles.heading}>공휴일 보정</Label>
      <Label muted style={styles.description}>
        임시공휴일을 추가하거나 달력에 표시된 공휴일을 해제할 수 있어요.
      </Label>

      {overrides.map((override) => (
        <View key={override.date} style={styles.row}>
          <Label style={styles.itemLabel}>
            {override.date} · {override.name ?? '공휴일 해제'}
          </Label>
          <Button
            labelSize={buttonLabelSize}
            style={styles.button}
            title="삭제"
            onPress={() => removeHolidayOverride(override.date)}
          />
        </View>
      ))}

      <Button
        labelSize={buttonLabelSize}
        title="공휴일 보정 추가"
        style={styles.addButton(theme)}
        onPress={() => setEditorOpen(true)}
      />

      {isEditorOpen ? (
        <Dialog
          titleSize={design.type.title}
          title="공휴일 보정"
          onClose={() => setEditorOpen(false)}
          footer={
            <Button
              labelSize={design.type.body}
              title="저장"
              bold
              style={styles.action}
              disabled={invalid}
              onPress={handleSave}
            />
          }
        >
          <HolidayDateInput date={date} onChange={setDate} />
          <Input
            accessibilityLabel="공휴일 이름"
            value={name}
            onChangeText={setName}
            placeholder="공휴일 이름 (비우면 공휴일 해제)"
          />
          {validationError ? (
            <Label style={styles.validation(theme)}>{validationError}</Label>
          ) : null}
        </Dialog>
      ) : null}
    </View>
  );
}
