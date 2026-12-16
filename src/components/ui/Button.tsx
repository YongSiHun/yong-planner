import Feather from '@expo/vector-icons/Feather';
import { useContext, type ComponentProps } from 'react';
import { DialogTextContext } from './Label';
import { design } from './tokens';
import { Pressable, Text, type ViewStyle } from 'react-native';
import { useTheme } from './theme';
import * as styles from './Button.styles';

interface ButtonProps {
  title: string;
  icon?: ComponentProps<typeof Feather>['name'];
  onPress(): void;
  disabled?: boolean;
  onDisabledPress?(): void;
  selected?: boolean;
  danger?: boolean;
  dialogDanger?: boolean;
  textColor?: string;
  accessibilityLabel?: string;
  style?: ViewStyle;
  compact?: boolean;
  bold?: boolean;
  labelSize?: number;
}

// 접근성 상태와 누르기 동작을 버튼에 연결.
export function Button({
  title,
  icon,
  onPress,
  disabled = false,
  onDisabledPress,
  selected = false,
  danger = false,
  dialogDanger = false,
  textColor,
  accessibilityLabel,
  style,
  compact = false,
  bold = true,
  labelSize,
}: ButtonProps) {
  const theme = useTheme();
  const inDialog = useContext(DialogTextContext);
  const labelStyle = styles.buttonLabel(
    textColor,
    danger,
    theme,
    labelSize,
    selected,
    bold,
    inDialog,
    dialogDanger,
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled, selected }}
      disabled={disabled && !onDisabledPress}
      onPress={disabled ? onDisabledPress : onPress}
      style={styles.button(compact, selected, theme, disabled, style)}
    >
      {icon ? (
        <Feather name={icon} size={design.icon.header} color={labelStyle.color} />
      ) : (
        <Text style={labelStyle}>{title}</Text>
      )}
    </Pressable>
  );
}
