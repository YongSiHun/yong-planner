import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 날짜 행 배경과 드래그 표시 순서 설정.
export function screenPressableStyle(theme: Theme, isToday: boolean, dragging: boolean) {
  return {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: design.space.xs,
    borderBottomWidth: 0.5,
    borderBottomColor: theme.line,
    backgroundColor: isToday ? theme.selected : 'transparent',
    zIndex: Number(dragging),
  } as const;
}

export const screenViewStyle = { flex: 1, minWidth: 0, paddingVertical: 2 } as const;

export const screenViewStyle2 = {
  flexDirection: 'row',
  alignItems: 'center',
  flexWrap: 'wrap',
} as const;

// 반복 일정 예외 설명에 보조 텍스트 적용.
export function screenTextStyle(theme: Theme) {
  return {
    fontFamily: design.font.regular,
    fontSize: design.type.caption,
    lineHeight: design.lineHeights.caption,
    color: theme.muted,
  } as const;
}

export const insertFirst = { width: 16, alignSelf: 'stretch', marginLeft: -6 } as const;
