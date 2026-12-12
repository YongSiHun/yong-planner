import type { Theme } from '../ui/palette';
import { design } from '../ui/tokens';

export const HEADER_HEIGHT = 51;
export const bar = {
  minHeight: HEADER_HEIGHT,
  width: '100%',
  maxWidth: design.layout.contentMaxWidth,
  alignSelf: 'center',
  flexDirection: 'row',
  alignItems: 'center',
  paddingLeft: design.space.md,
} as const;
export const heading = { flex: 1, minWidth: 0, justifyContent: 'center' } as const;
export const actions = { flexDirection: 'row', alignItems: 'center' } as const;
const iconTarget = {
  width: design.touchTarget,
  minHeight: design.touchTarget,
  flexShrink: 0,
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: design.radius.medium,
} as const;

// 헤더 아이콘의 터치 영역 설정.
export function iconButton(theme: Theme, disabled: boolean) {
  return ({ pressed }: import('react-native').PressableStateCallbackType) => ({
    ...iconTarget,
    opacity: disabled ? 0.4 : 1,
    backgroundColor: pressed ? theme.selected : 'transparent',
  });
}
// 안전 영역에 헤더 배경 적용.
export function safeArea(theme: Theme) {
  return { backgroundColor: theme.bg } as const;
}
// 헤더에 배경과 너비 적용.
export function surface(theme: Theme) {
  return {
    backgroundColor: theme.bg,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
  } as const;
}
// 헤더 제목 글꼴과 색 설정.
export function title(theme: Theme) {
  return {
    color: theme.accent,
    fontFamily: design.font.bold,
    fontSize: design.type.title + 1,
    lineHeight: design.lineHeights.title,
  } as const;
}
