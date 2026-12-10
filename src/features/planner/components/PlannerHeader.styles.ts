import { HEADER_HEIGHT } from '../../../components/navigation/AppHeader.styles';
import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export function icon(leading: boolean, disabled: boolean) {
  return {
    width: 36,
    height: HEADER_HEIGHT,
    alignItems: leading ? 'flex-start' : 'center',
    paddingHorizontal: leading ? 6 : 0,
    justifyContent: 'center',
    borderRadius: design.radius.small,
    backgroundColor: 'transparent',
    flexShrink: 0,
    opacity: disabled ? 0.35 : 1,
  } as const;
}

export const navigation = {
  flexDirection: 'row',
  alignItems: 'center',
  flex: 1,
  minWidth: 0,
} as const;

export function monthArrow(theme: Theme) {
  return {
    fontSize: design.type.display,
    lineHeight: design.lineHeights.display,
    fontFamily: design.font.bold,
    color: theme.muted,
  } as const;
}

export const monthTrigger = {
  flex: 1,
  minWidth: 0,
  minHeight: HEADER_HEIGHT,
  justifyContent: 'center',
} as const;

export function monthTitle(theme: Theme) {
  return {
    color: theme.accent,
    fontSize: design.type.title + 1,
    lineHeight: design.lineHeights.title,
    fontFamily: design.font.bold,
    textAlign: 'center',
    fontVariant: ['tabular-nums'] as const,
  } as const;
}
