import { memo } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Pressable, View } from 'react-native';
import { useTheme } from '../../../components/ui';
import type { MemoHistoryBarModel } from '../types/presentation';
import * as styles from './MemoHistoryBar.styles';

// 되돌리기와 다시 실행 버튼 표시.
export const MemoHistoryBar = memo(function MemoHistoryBar({
  disabled,
  readOnly,
  canUndo,
  canRedo,
  undo,
  redo,
}: MemoHistoryBarModel) {
  const theme = useTheme();

  if (readOnly) {
    return null;
  }

  return (
    <View style={styles.toolbar(theme)}>
      <HistoryButton
        label="실행 취소"
        icon="rotate-ccw"
        disabled={disabled || !canUndo}
        onPress={undo}
      />
      <HistoryButton
        label="다시 실행"
        icon="rotate-cw"
        disabled={disabled || !canRedo}
        onPress={redo}
      />
    </View>
  );
});

// 기록 명령 하나를 아이콘과 연결.
function HistoryButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: 'rotate-ccw' | 'rotate-cw';
  disabled: boolean;
  onPress(): void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.historyAction(disabled)}
    >
      <Feather name={icon} size={22} color={theme.accent} />
    </Pressable>
  );
}
