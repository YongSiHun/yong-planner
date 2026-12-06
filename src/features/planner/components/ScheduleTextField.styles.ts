import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export function maxInputHeight(fontScale: number) {
  return design.lineHeights.body * fontScale * 4 + 4;
}

export function input(theme: Theme, height?: number) {
  return {
    fontFamily: design.font.regular,
    fontSize: design.type.body,
    lineHeight: design.lineHeights.body,
    includeFontPadding: true,
    color: theme.text,
    backgroundColor: theme.selected,
    borderRadius: design.radius.pill,
    paddingHorizontal: design.space.sm,
    paddingVertical: 2,
    height,
    flexBasis: 80,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 80,
    maxWidth: '100%',
  } as const;
}
