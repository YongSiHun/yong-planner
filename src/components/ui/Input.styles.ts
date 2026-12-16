import { dialogText } from './Label.styles';
import type { StyleProp, TextStyle } from 'react-native';
import type { Theme } from './palette';
import { design } from './tokens';

export const pillMinHeight = design.touchTarget;

// 일정 입력창에 공통 배경과 타원형 테두리를 적용.
export function pillInput(theme: Theme) {
  return {
    backgroundColor: theme.bg,
    borderColor: theme.accent,
    borderWidth: 1,
    borderRadius: design.radius.pill,
    paddingHorizontal: design.space.md,
    paddingVertical: design.space.sm,
    minHeight: pillMinHeight,
  } as const;
}

// 공통 입력창 스타일에 형태와 화면별 설정을 적용.
export function input(
  theme: Theme,
  propsMultiline: boolean | undefined,
  contentHeight: number,
  shape: 'pill' | undefined,
  propsStyle: StyleProp<TextStyle> | undefined,
  inDialog = false,
) {
  return [
    {
      color: theme.text,
      backgroundColor: theme.bg,
      borderColor: theme.line,
      borderWidth: 1,
      borderRadius: design.radius.medium,
      padding: design.space.md,
      minHeight: design.controlHeight,
      height: propsMultiline ? contentHeight : undefined,
      fontSize: design.type.body,
      lineHeight: design.lineHeights.body,
      fontFamily: design.font.regular,
      textAlignVertical: propsMultiline ? 'top' : 'center',
    } as const,
    shape === 'pill' && pillInput(theme),
    propsStyle,
    inDialog && dialogText(theme),
  ] as const;
}

export function placeholderColor(theme: Theme, inDialog: boolean) {
  return inDialog ? theme.accent : theme.muted;
}
