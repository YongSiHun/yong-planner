import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const rowContent = { flex: 1, gap: design.space.xs } as const;

export const timestamp = {
  fontFamily: design.font.regular,
  fontSize: design.type.caption,
  lineHeight: design.lineHeights.caption,
  marginTop: 0,
} as const;

// 메모 행의 선택 배경과 안쪽 여백 설정.
export function memoRow(theme: Theme, selected: boolean) {
  return ({ pressed }: import('react-native').PressableStateCallbackType) =>
    ({
      flexDirection: 'row',
      alignItems: 'center',
      gap: design.space.md,
      paddingVertical: design.space.sm,
      paddingHorizontal: design.layout.pagePadding,
      borderBottomWidth: 1,
      borderBottomColor: theme.line,
      backgroundColor: selected || pressed ? theme.selected : theme.bg,
    }) as const;
}

// 목록에 표시할 메모 제목 스타일 설정.
export function memoTitle(theme: Theme) {
  return {
    color: theme.text,
    fontFamily: design.font.medium,
    fontSize: design.type.action,
    lineHeight: design.lineHeights.action,
  } as const;
}

// 본문 미리보기의 글꼴과 색상 설정.
export function preview(theme: Theme) {
  return {
    color: theme.muted,
    fontFamily: design.font.regular,
    fontSize: design.type.body,
    lineHeight: design.lineHeights.body,
  } as const;
}

// 선택 표시의 색과 위치 설정.
export function selectionMark(theme: Theme, selected: boolean) {
  return {
    width: 24,
    height: 24,
    borderRadius: design.radius.small,
    borderWidth: 1.5,
    borderColor: selected ? theme.accent : theme.muted,
    backgroundColor: selected ? theme.accent : theme.bg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  } as const;
}
