import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const form = { gap: design.space.md } as const;
export const actions = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  gap: design.space.sm,
} as const;

// 반복 일정 양식 제목 스타일 설정.
export function title(theme: Theme) {
  return {
    color: theme.accent,
    fontFamily: design.font.bold,
    fontSize: design.type.title,
    lineHeight: design.lineHeights.title,
  } as const;
}

// 반복 일정 오류 안내 색상 설정.
export function error(theme: Theme) {
  return { color: theme.red } as const;
}
