import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';
export { action } from '../../../components/ui/Dialog.styles';

export const timePickerViewStyle = {
  flexDirection: 'row',
  flexShrink: 0,
  gap: design.space.xs,
} as const;
export const period = { minWidth: design.touchTarget, paddingHorizontal: 0 } as const;

export const timePickerViewStyle2 = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  flexShrink: 0,
  alignItems: 'center',
  gap: design.space.md,
  paddingTop: design.space.sm,
  paddingBottom: 0,
} as const;

export const clockFields = {
  flex: 1,
  minWidth: 144,
  flexDirection: 'row',
  alignItems: 'center',
  gap: design.space.sm,
} as const;

export const timeField = { flex: 1, minWidth: 0 } as const;

export const timePickerInputStyle = {
  textAlign: 'center',
  fontSize: design.type.action,
  lineHeight: design.lineHeights.action,
  fontFamily: design.font.medium,
  paddingHorizontal: design.space.sm,
  paddingVertical: design.space.sm,
} as const;
export const timeUnit = {
  fontSize: design.type.action,
  lineHeight: design.lineHeights.action,
  fontFamily: design.font.medium,
} as const;

export const footer = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: design.space.lg,
} as const;
export const clearSlot = { flexGrow: 1, flexDirection: 'row' } as const;

// 시간 설정 대상 미리보기의 크기와 배경 설정.
export function preview(theme: Theme) {
  return {
    marginTop: design.space.sm,
    flexShrink: 1,
    minHeight: 0,
    overflow: 'hidden',
    backgroundColor: theme.surface,
    borderRadius: design.radius.medium,
    padding: design.space.sm,
    gap: design.space.xs,
  } as const;
}

export const previewScroll = {
  maxHeight: design.lineHeights.body * design.layout.previewRows,
  flexShrink: 1,
  minHeight: 0,
  flexGrow: 0,
} as const;

export const previewContent = { paddingRight: design.space.sm } as const;

// 알람 설정 안내에 강조 색상 지정.
export function alarmNotice(theme: Theme) {
  return {
    color: theme.red,
    fontSize: design.type.small,
    lineHeight: design.lineHeights.small,
  } as const;
}
