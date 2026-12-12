import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const listHeader = {
  padding: design.layout.pagePadding,
  paddingBottom: design.space.md,
} as const;

export const list = {
  paddingHorizontal: design.layout.pagePadding,
  paddingBottom: design.layout.bottomSpace,
  gap: design.space.sm,
  flexGrow: 1,
} as const;
export const details = { flex: 1, minWidth: 0, gap: design.space.xs } as const;
export const planTitle = { fontFamily: design.font.bold } as const;
export const empty = { textAlign: 'center', paddingVertical: design.space.lg } as const;

// 반복 일정 카드의 배경과 테두리 설정.
export function plan(theme: Theme) {
  return ({ pressed }: import('react-native').PressableStateCallbackType) =>
    ({
      flexDirection: 'row',
      alignItems: 'center',
      gap: design.space.md,
      borderWidth: 1,
      borderColor: theme.line,
      borderRadius: design.radius.medium,
      backgroundColor: pressed ? theme.selected : theme.bg,
      padding: design.space.md,
    }) as const;
}
