import { useState, type ComponentRef } from 'react';
import { Keyboard, View, type TextInput } from 'react-native';
import { Button, Input, Label, styles as layout, useTheme } from '../../../components/ui';
import { Dialog } from '../../../components/ui/Dialog';
import { useScheduleText } from '../../../hooks/useScheduleText';
import { Calendar } from '../../planner/components/Calendar';
import type { RecurringPlan } from '../../planner/types';
import { useRecurringDraft } from '../hooks/useRecurringDraft';
import type { CalendarField } from '../types';
import { DateFields } from './RecurringDateFields';
import { WeekdaySelector } from './WeekdaySelector';
import * as styles from './RecurringForm.styles';

const holidayPolicies = [
  { value: 'include', label: '공휴일 포함' },
  { value: 'exclude', label: '공휴일 제외' },
  { value: 'only', label: '공휴일만' },
] as const;

// 반복 일정 이름·시간·요일·기간 양식 표시.
export function RecurringForm({
  initial,
  onClose,
  onInputFocus,
  onInputLayout,
}: {
  initial: RecurringPlan;
  onClose(): void;
  onInputFocus(input: ComponentRef<typeof TextInput> | null): void;
  onInputLayout(): void;
}) {
  const theme = useTheme();
  const state = useRecurringDraft(initial, onClose);
  const { draft, disabled } = state;
  const [calendar, setCalendar] = useState<CalendarField | null>(null);
  const changeTitle = useScheduleText((title) => state.change({ title }));
  const inputProps = {
    onInputFocus,
    onLayout: onInputLayout,
    editable: !disabled,
    shape: 'pill',
  } as const;

  // 키보드를 닫고 선택한 날짜의 달력 열기.
  function openCalendar(field: CalendarField) {
    Keyboard.dismiss();
    setCalendar(field);
  }

  // 달력에서 고른 날짜를 초안에 반영.
  function selectDate(date: string) {
    if (calendar) {
      state.change({ [calendar]: date });
      setCalendar(null);
    }
  }

  return (
    <View style={styles.form}>
      <Label style={styles.title(theme)}>
        {state.existing ? '반복 일정 수정' : '반복 일정 추가'}
      </Label>
      <Label>일정 이름</Label>
      <Input
        {...inputProps}
        accessibilityLabel="반복 일정 이름"
        multiline
        value={draft.title}
        onChangeText={changeTitle}
        placeholder="예) 운동"
      />
      <Label>시간 (선택)</Label>
      <Input
        {...inputProps}
        accessibilityLabel="반복 일정 시간"
        value={draft.time ?? ''}
        onChangeText={(time) => state.change({ time: time || null })}
        placeholder="예) 08:30"
      />
      <Label>공휴일에 반복하기</Label>
      <View style={layout.row}>
        {holidayPolicies.map((policy) => (
          <Button
            key={policy.value}
            title={policy.label}
            disabled={disabled}
            selected={draft.holidayPolicy === policy.value}
            onPress={() => state.change({ holidayPolicy: policy.value })}
          />
        ))}
      </View>
      <WeekdaySelector plan={draft} onChange={state.change} disabled={disabled} />
      <DateFields
        plan={draft}
        onChange={state.change}
        onSelect={openCalendar}
        disabled={disabled}
      />
      <RecurringActions state={state} />
      {calendar ? (
        <RecurringCalendar
          field={calendar}
          draft={draft}
          onSelect={selectDate}
          onClose={() => setCalendar(null)}
        />
      ) : null}
    </View>
  );
}

// 반복 일정 저장·취소·삭제 동작 표시.
function RecurringActions({ state }: { state: ReturnType<typeof useRecurringDraft> }) {
  const theme = useTheme();
  const invalid = state.error !== null;
  const showError = invalid && state.changed;
  const cannotSave = invalid || state.disabled;

  return (
    <>
      {showError ? <Label style={styles.error(theme)}>{state.error}</Label> : null}
      <View style={styles.actions}>
        <Button title="취소" disabled={state.busy} onPress={state.close} />
        <Button title="저장" selected disabled={cannotSave} onPress={() => void state.save()} />
      </View>
      {state.existing ? (
        <Button
          title="반복 일정 삭제"
          danger
          disabled={state.disabled}
          style={layout.textAction}
          onPress={state.requestDelete}
        />
      ) : null}
    </>
  );
}

// 시작일과 종료일의 범위를 달력에 적용.
function RecurringCalendar({
  field,
  draft,
  onSelect,
  onClose,
}: {
  field: CalendarField;
  draft: RecurringPlan;
  onSelect(date: string): void;
  onClose(): void;
}) {
  const pickingEnd = field === 'endDate';

  return (
    <Dialog title={pickingEnd ? '종료일 선택' : '시작일 선택'} onClose={onClose}>
      <Calendar
        selected={draft[field] ?? draft.startDate}
        minimum={pickingEnd ? draft.startDate : undefined}
        maximum={pickingEnd ? undefined : (draft.endDate ?? undefined)}
        onSelect={onSelect}
      />
    </Dialog>
  );
}
