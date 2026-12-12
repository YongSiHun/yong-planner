import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const todayButtonViewStyle = {
  position: 'absolute',
  bottom: design.space.md,
  right: design.layout.pagePadding,
} as const;

// 오늘 버튼의 모양·위치·터치 크기 설정.
export function todayButtonPressableStyle(theme: Theme) {
  return ({ pressed }: import('react-native').PressableStateCallbackType) =>
    ({
      backgroundColor: theme.accent,
      borderRadius: design.radius.medium,
      borderWidth: 1,
      borderColor: theme.accent,
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: design.touchTarget,
      paddingHorizontal: design.space.sm,
      justifyContent: 'center',
      opacity: pressed ? 0.8 : 1,
    }) as const;
}

// 오늘 버튼 글자 색과 크기 설정.
export function todayButtonTextStyle(theme: Theme) {
  return {
    color: theme.onAccent,
    fontSize: design.type.small,
    lineHeight: design.lineHeights.small,
    fontFamily: design.font.medium,
  } as const;
}

export const todayButtonHitSlop = design.space.xs;
