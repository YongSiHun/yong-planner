import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { fontForWeight } from './typography';
import * as styles from './Label.styles';
import { useTheme } from './theme';
import { design } from './tokens';

export const DialogTextContext = createContext(false);

// 테마에 맞는 텍스트 레이블 표시.
export function Label({
  children,
  muted = false,
  style,
}: {
  children: ReactNode;
  muted?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const theme = useTheme();
  const inDialog = useContext(DialogTextContext);
  const flattened = StyleSheet.flatten(style);
  const fontFamily =
    flattened?.fontFamily ?? (inDialog ? design.font.bold : fontForWeight(flattened?.fontWeight));

  return (
    <Text
      style={styles.label(
        fontFamily,
        flattened?.fontSize ?? design.type.body,
        muted,
        theme,
        style,
        inDialog,
      )}
    >
      {children}
    </Text>
  );
}
