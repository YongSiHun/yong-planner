import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, design, Input, Label, useTheme } from '../../../components/ui';
import { Dialog } from '../../../components/ui/Dialog';
import type { Theme } from '../../../components/ui/palette';
import { timeChangeClearsAlarm } from '../services/alarms';
import { boundedClockInput, formatSchedulePreview, timeFromFields } from '../services/time';
import type { DailyPlanItem, TimeFormat } from '../types';
import * as styles from './TimePicker.styles';

// 일정 시간과 알람의 편집 대화상자 표시.
export function TimePicker({
  item,
  items = [item],
  format,
  count = 1,
  hasExistingTime,
  clearTitle = '시간 지우기',
  title = '시간 설정',
  alarmSetting = false,
  onClose,
  onSave,
}: {
  item: DailyPlanItem;
  items?: readonly DailyPlanItem[];
  format: TimeFormat;
  count?: number;
  title?: string;
  alarmSetting?: boolean;
  hasExistingTime?: boolean;
  clearTitle?: string;
  onClose(): void;
  onSave(time: string | null): void;
}) {
  const theme = useTheme();
  const [hour, setHour] = useState(() => initialHour(item.time, format));
  const [minute, setMinute] = useState(item.time?.slice(3) ?? '00');
  const [period, setPeriod] = useState<'am' | 'pm'>(() =>
    Number(item.time?.slice(0, 2) ?? 9) >= 12 ? 'pm' : 'am',
  );
  const time = timeFromFields(hour, minute, period, format);
  const is12 = format === '12h';
  const hasTime = hasExistingTime ?? Boolean(item.time);
  const preview = useMemo(() => formatSchedulePreview(items, format), [items, format]);

  return (
    <Dialog
      title={title}
      headerNotice={renderAlarmNotice(items, time, alarmSetting, theme)}
      scrollable={false}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          <View style={styles.clearSlot}>
            {hasTime ? (
              <Button
                bold
                labelSize={design.type.body}
                title={clearTitle}
                danger
                onPress={() => onSave(null)}
                style={styles.action}
              />
            ) : null}
          </View>
          <Button
            bold
            labelSize={design.type.body}
            title="적용"
            disabled={time === null}
            onPress={() => onSave(time)}
            style={styles.action}
          />
        </View>
      }
    >
      <View style={styles.preview(theme)}>
        <Label muted>{count}개 일정에 적용</Label>
        <ScrollView
          accessibilityLabel="선택한 일정 목록"
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={styles.previewScroll}
          contentContainerStyle={styles.previewContent}
        >
          <Label>{preview}</Label>
        </ScrollView>
      </View>
      <View style={styles.timePickerViewStyle2}>
        {is12 ? (
          <View style={styles.timePickerViewStyle}>
            <Button
              compact
              style={styles.period}
              title="오전"
              selected={period === 'am'}
              onPress={() => setPeriod('am')}
            />
            <Button
              compact
              style={styles.period}
              title="오후"
              selected={period === 'pm'}
              onPress={() => setPeriod('pm')}
            />
          </View>
        ) : null}
        <View style={styles.clockFields}>
          <View style={styles.timeField}>
            <Input
              shape="pill"
              accessibilityLabel="시"
              value={hour}
              onChangeText={(value) =>
                setHour(boundedClockInput(value, hour, is12 ? 1 : 0, is12 ? 12 : 23))
              }
              keyboardType="number-pad"
              style={styles.timePickerInputStyle}
            />
          </View>
          <Label style={styles.timeUnit}>시</Label>
          <View style={styles.timeField}>
            <Input
              shape="pill"
              accessibilityLabel="분"
              value={minute}
              onChangeText={(value) => setMinute(boundedClockInput(value, minute, 0, 59))}
              keyboardType="number-pad"
              style={styles.timePickerInputStyle}
            />
          </View>
          <Label style={styles.timeUnit}>분</Label>
        </View>
      </View>
    </Dialog>
  );
}

// 저장된 시간에서 입력할 시 값을 추출.
function initialHour(time: string | null | undefined, format: TimeFormat): string {
  const hour = Number(time?.slice(0, 2) ?? 9);

  return String(format === '12h' ? hour % 12 || 12 : hour);
}

// 알람 설정과 제거 시 필요한 안내 표시.
function renderAlarmNotice(
  items: readonly DailyPlanItem[],
  time: string | null,
  alarmSetting: boolean,
  theme: Theme,
) {
  if (alarmSetting) {
    return (
      <Label style={styles.alarmNotice(theme)}>선택한 일정의 시간과 알람을 함께 설정해요.</Label>
    );
  }
  const visible = time !== null && items.some((item) => timeChangeClearsAlarm(item, time));

  return visible ? (
    <Label style={styles.alarmNotice(theme)}>알람이 설정된 일정은 알람이 해제돼요</Label>
  ) : null;
}
