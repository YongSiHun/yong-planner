import { memo } from 'react';
import { View } from 'react-native';
import type { ScheduleInputChipProps } from '../types/presentation';
import { ScheduleChip } from './ScheduleChip';
import * as styles from './ScheduleInputChip.styles';

// 편집 중 비활성 일정을 터치 가능한 칩으로 표시.
export const ScheduleInputChip = memo(function ScheduleInputChip({
  entry,
  timeFormat,
  onActivate,
  onRecord,
}: ScheduleInputChipProps) {
  return (
    <View onLayout={(event) => onRecord(entry.key, event)} style={styles.chipWrapper}>
      <ScheduleChip
        content={entry.content}
        important={entry.important}
        alarm={entry.alarm}
        timeFormat={timeFormat}
        onPress={() => onActivate(entry.key, 'edit')}
        onLongPress={() => onActivate(entry.key, 'edit')}
        onBefore={() => onActivate(entry.key, 'before')}
        onAfter={() => onActivate(entry.key, 'after')}
      />
    </View>
  );
});
