import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export function input(theme: Theme, height?: number, fontScale = 1) {
  return {
    fontFamily: design.font.regular,
    fontSize: design.type.body,
    lineHeight: design.lineHeights.body,
    includeFontPadding: true,
    color: theme.text,
    paddingHorizontal: 0,
    paddingVertical: 2,
    height:
      height === undefined
        ? undefined
        : Math.min(height, design.lineHeights.body * fontScale * 4 + 4),
    flexBasis: 80,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 80,
    maxWidth: '100%',
  } as const;
}
