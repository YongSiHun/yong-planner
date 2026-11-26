import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export function toolbar(theme: Theme) {
  return {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: theme.line,
    backgroundColor: theme.bg,
    paddingHorizontal: design.space.sm,
  } as const;
}

export function historyAction(disabled: boolean) {
  return {
    width: design.touchTarget,
    height: design.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.35 : 1,
  } as const;
}
