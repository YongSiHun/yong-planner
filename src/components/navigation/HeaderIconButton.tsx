import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { Pressable } from 'react-native';
import { useTheme } from '../ui/theme';
import { design } from '../ui/tokens';
import * as styles from './AppHeader.styles';

// 공통 헤더 아이콘과 접근성 이름 표시.
export function HeaderIconButton({
  label,
  icon,
  danger = false,
  disabled = false,
  onPress,
}: {
  label: string;
  icon: ComponentProps<typeof Feather>['name'];
  danger?: boolean;
  disabled?: boolean;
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
      style={styles.iconButton(theme, disabled)}
    >
      <Feather name={icon} size={design.icon.header} color={danger ? theme.red : theme.accent} />
    </Pressable>
  );
}
