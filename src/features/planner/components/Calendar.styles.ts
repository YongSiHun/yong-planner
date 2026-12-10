import { layout as layoutStyles } from '../../../components/ui/layout.styles';
import { design } from '../../../components/ui/tokens';
import type { Theme } from '../../../components/ui/palette';

export const weekdayHeadingViewStyle = {
  flex: 1,
  minWidth: 0,
  alignItems: 'center',
  paddingVertical: design.space.sm,
} as const;

export function weekdayHeadingLabelStyle(color: string) {
  return { color } as const;
}

export const calendarDateViewStyle = { flex: 1, minWidth: 0, padding: 1 } as const;

export function calendarDateButtonStyle(isToday: boolean, theme: Theme) {
  return {
    paddingHorizontal: 0,
    minWidth: 0,
    paddingVertical: design.space.sm,
    minHeight: design.controlHeight,
    borderWidth: isToday ? 1 : 0,
    borderColor: theme.accent,
  } as const;
}

export function calendarDateViewStyle2(theme: Theme) {
  return {
    position: 'absolute',
    bottom: design.space.xs,
    alignSelf: 'center',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.accent,
  } as const;
}

export const calendarCellViewStyle = { flex: 1, minWidth: 0 } as const;

export const calendarViewStyle = [
  layoutStyles.row,
  { justifyContent: 'space-between' } as const,
] as const;

export const calendarViewStyle2 = { flexDirection: 'row' } as const;
