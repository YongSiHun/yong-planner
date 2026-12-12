import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 상태에 맞는 일정 칩 테두리·배경 지정.
export function chip(selected: boolean, theme: Theme, important = false) {
  return ({ pressed }: import('react-native').PressableStateCallbackType) =>
    ({
      backgroundColor: chipBackground(selected, important, theme),
      borderColor: selected || important ? theme.accent : theme.line,
      borderWidth: 1,
      borderRadius: design.radius.pill,
      paddingHorizontal: design.space.sm,
      paddingVertical: 1,
      maxWidth: '100%',
      opacity: pressed ? 0.75 : 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    }) as const;
}

// 일정 칩의 텍스트와 중요 표시 스타일 적용.
export function chipLabel(selected: boolean, theme: Theme, important = false) {
  return {
    color: selected ? theme.onAccent : theme.text,
    fontFamily: important ? design.font.bold : design.font.regular,
    includeFontPadding: false,
    fontSize: design.type.body,
    lineHeight: design.lineHeight,
    flexShrink: 1,
  } as const;
}

// 칩 앞뒤 입력을 위한 가장자리 터치 영역 설정.
export function chipEdge(side: 'left' | 'right') {
  return { position: 'absolute', [side]: 0, top: 0, bottom: 0, width: 8 } as const;
}

// 선택과 중요 상태에 맞는 칩 배경 조회.
function chipBackground(selected: boolean, important: boolean, theme: Theme): string {
  if (selected) {
    return theme.accent;
  }

  return important ? theme.selected : theme.bg;
}
