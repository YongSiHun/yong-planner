import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 일정 선택 메뉴의 배경과 높이 설정.
export function container(theme: Theme) {
  return {
    backgroundColor: theme.bg,
    borderTopWidth: 1,
    borderTopColor: theme.line,
    paddingHorizontal: design.space.md,
    paddingVertical: design.space.sm,
  } as const;
}

export const actions = { flexDirection: 'row', gap: design.space.sm } as const;
export const action = { flex: 1, paddingHorizontal: 0 } as const;
