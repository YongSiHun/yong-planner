import { HEADER_HEIGHT } from '../../../components/navigation/AppHeader.styles';
import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const navigation = {
  flexDirection: 'row',
  alignItems: 'center',
  flex: 1,
  minWidth: 0,
} as const;

export const monthTrigger = {
  flex: 1,
  minWidth: 0,
  minHeight: HEADER_HEIGHT,
  justifyContent: 'center',
} as const;

// 월 제목에 테마 색과 글꼴 적용.
export function monthTitle(theme: Theme) {
  return {
    color: theme.accent,
    fontSize: design.type.title,
    lineHeight: design.lineHeights.title,
    fontFamily: design.font.bold,
    textAlign: 'center',
    fontVariant: ['tabular-nums'] as const,
  } as const;
}
