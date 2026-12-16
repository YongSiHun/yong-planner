import type { StyleProp, TextStyle } from 'react-native';
import type { Theme } from './palette';
import { lineHeightForSize } from './tokens';

// 크기와 두께에 맞춰 텍스트 스타일 설정.
export function label(
  fontFamily: string,
  fontSize: number,
  muted: boolean,
  theme: Theme,
  style: StyleProp<TextStyle> | undefined,
  inDialog = false,
) {
  return [
    {
      color: muted ? theme.muted : theme.text,
      fontSize,
      lineHeight: lineHeightForSize(fontSize),
    } as const,
    style,
    inDialog && dialogText(theme),
    { fontFamily, fontWeight: 'normal' } as const,
  ] as const;
}

export function dialogText(theme: Theme) {
  return { color: theme.accent, textAlign: 'center' } as const;
}
