import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const recurringNotePressableStyle = { minHeight: 32, justifyContent: 'center' } as const;

// 반복 일정 텍스트에 강조 색과 글꼴 적용.
export function recurringNoteTextStyle(theme: Theme) {
  return {
    color: theme.accent,
    fontFamily: design.font.regular,
    fontSize: design.type.body,
    lineHeight: design.lineHeight,
  } as const;
}

// 반복 표시 아이콘에 보조 색상 적용.
export function recurringNoteTextStyle2(theme: Theme) {
  return { color: theme.muted } as const;
}

export const recurringNoteViewStyle = {
  paddingVertical: design.space.xs,
  gap: design.space.xs,
} as const;

export const recurringNoteViewStyle2 = { flexDirection: 'row', flexWrap: 'wrap' } as const;
