import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 복사·이동 도구 모음 배경과 여백 설정.
export function container(theme: Theme) {
  return {
    padding: design.space.md,
    backgroundColor: theme.bg,
    borderTopWidth: 1,
    borderTopColor: theme.line,
    gap: design.space.xs,
  } as const;
}

export const heading = { fontFamily: design.font.bold } as const;
export const actions = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  gap: design.space.sm,
} as const;

// 적용 버튼의 폭과 정렬 설정.
export function apply(theme: Theme) {
  return { backgroundColor: theme.accent } as const;
}
