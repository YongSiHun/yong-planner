import type { Theme } from '../../../components/ui/palette';
import {
  button as buttonStyle,
  buttonLabel as buttonLabelStyle,
} from '../../../components/ui/Button.styles';
import { design } from '../../../components/ui/tokens';

export const menuItem = {
  minHeight: design.controlHeight,
  alignItems: 'center',
  paddingHorizontal: 0,
  paddingVertical: design.space.md,
} as const;

// 공통 버튼의 글꼴·강조색·선택 굵기를 사용해 메뉴 사이의 표현을 통일한다.
export function sortValue(theme: Theme, selected = false) {
  return {
    ...buttonLabelStyle(undefined, false, theme, design.type.action, selected, false),
    flex: 1,
    minWidth: 0,
  } as const;
}

export const sortOptions = { gap: design.space.xs } as const;

// 활성 정렬 옵션의 색과 터치 영역 설정.
export function sortOption(theme: Theme, selected: boolean, disabled: boolean) {
  return buttonStyle(false, selected, theme, disabled, {
    minHeight: design.controlHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: design.space.md,
    paddingVertical: design.space.sm,
    gap: design.space.sm,
  });
}

export const menuDialog = {
  maxWidth: design.layout.menuMaxWidth,
  paddingVertical: design.space.md,
} as const;

export const sortDialog = {
  maxWidth: design.layout.dialogMaxWidth,
  paddingVertical: design.space.lg,
} as const;
