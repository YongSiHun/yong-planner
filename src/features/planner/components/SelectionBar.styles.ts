import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 일정 선택 메뉴의 배경과 높이 설정.
export function container(theme: Theme) {
  return {
    backgroundColor: theme.bg,
    borderTopWidth: 1,
    borderTopColor: theme.line,
    paddingHorizontal: design.space.md,
    paddingBottom: design.space.sm,
  } as const;
}

export const heading = {
  flexDirection: 'row',
  alignItems: 'center',
} as const;

// 선택 개수의 글꼴과 색 설정.
export function count(theme: Theme) {
  return {
    color: theme.text,
    flex: 1,
    paddingHorizontal: design.space.xs,
    fontFamily: design.font.semibold,
    fontSize: design.type.small,
    lineHeight: design.lineHeights.small,
  } as const;
}

export const actions = {
  flexDirection: 'row',
  alignItems: 'stretch',
  gap: design.space.sm,
} as const;

// 선택 동작 버튼의 터치 영역을 설정.
export function action(theme: Theme) {
  return {
    flex: 1,
    paddingHorizontal: design.space.xs,
    backgroundColor: theme.surface,
  } as const;
}

export function notice(theme: Theme) {
  return { color: theme.text };
}
