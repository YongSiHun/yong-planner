import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../../components/ui';
import type { NoteSelectionModel } from '../types/presentation';
import { CopyBar } from './CopyBar';
import * as styles from './PlannerFooter.styles';
import { SelectionBar } from './SelectionBar';

// 현재 모드에 맞는 플래너 하단 동작 표시.
export function PlannerFooter({
  selection,
  month,
  keyboardVisible,
  onToday,
}: {
  selection: NoteSelectionModel;
  month: string;
  keyboardVisible: boolean;
  onToday(): void;
}) {
  const source = selection.copySource;
  const isCopying = source !== undefined;

  if (isCopying) {
    return (
      <CopyBar
        itemCount={selection.selectedItems.length}
        cutting={selection.cutting}
        count={selection.copyDates.size}
        onCopy={selection.copySelected}
        onCancel={selection.closeCopy}
      />
    );
  }
  const isSelecting = selection.active;

  if (isSelecting) {
    return <SelectionBar month={month} selection={selection} />;
  }
  if (keyboardVisible) {
    return null;
  }

  return <TodayButton onPress={onToday} />;
}

// 오늘 날짜로 이동하는 버튼 표시.
function TodayButton({ onPress }: { onPress(): void }) {
  const theme = useTheme();

  return (
    <View pointerEvents="box-none" style={styles.todayButtonViewStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="오늘 날짜로 이동"
        hitSlop={styles.todayButtonHitSlop}
        onPress={onPress}
        style={styles.todayButtonPressableStyle(theme)}
      >
        <Text style={styles.todayButtonTextStyle(theme)}>오늘로 이동</Text>
      </Pressable>
    </View>
  );
}
