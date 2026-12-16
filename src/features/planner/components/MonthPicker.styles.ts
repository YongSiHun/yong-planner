import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';
export { action as moveAction } from '../../../components/ui/Dialog.styles';

export const monthPickerViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: design.space.md,
} as const;

export const monthPickerViewStyle2 = { flex: 1, minWidth: 0 } as const;

export const monthPickerInputStyle = {
  textAlign: 'center',
  fontSize: design.type.action,
  lineHeight: design.lineHeights.action,
  fontFamily: design.font.bold,
  minHeight: design.touchTarget,
  paddingHorizontal: design.space.sm,
  paddingVertical: design.space.sm,
} as const;
export const unit = {
  fontSize: design.type.action,
  lineHeight: design.lineHeights.action,
  fontFamily: design.font.bold,
} as const;

// 월 선택 오류 문구 색상 설정.
export function validation(theme: Theme) {
  return {
    color: theme.red,
    fontSize: design.type.small,
    lineHeight: design.lineHeights.small,
    marginTop: design.space.xs,
  } as const;
}
