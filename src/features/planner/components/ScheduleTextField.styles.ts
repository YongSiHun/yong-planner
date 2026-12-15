import { pillInput } from '../../../components/ui/Input.styles';
import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 글꼴 배율에 맞춰 네 줄까지 표시.
export function maxInputHeight(fontScale: number) {
  return design.lineHeights.body * fontScale * 4 + design.space.xs * 2 + 2;
}

// 둥근 사각형 입력창을 활성 일정 줄 전체에 표시.
export function input(theme: Theme, height: number) {
  return {
    ...pillInput(theme),
    minHeight: 34,
    borderRadius: design.radius.medium,
    paddingVertical: design.space.xs,
    fontFamily: design.font.regular,
    fontSize: design.type.body,
    lineHeight: design.lineHeights.body,
    includeFontPadding: true,
    color: theme.text,
    height,
    width: '100%',
  } as const;
}
