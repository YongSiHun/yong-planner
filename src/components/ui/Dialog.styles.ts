import { design } from './tokens';
import type { Theme } from './palette';

export const dialogKeyboardAvoidingViewStyle = { flex: 1 } as const;

// 대화상자 안전 영역과 배경 설정.
export function dialogSafeAreaViewStyle(theme: Theme, keyboardVisible = false) {
  return {
    flex: 1,
    justifyContent: 'center',
    padding: keyboardVisible ? design.space.sm : design.space.lg,
    backgroundColor: theme.scrim,
  } as const;
}

export const dialogPressableStyle = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
} as const;

// 대화상자 본문 크기와 여백 설정.
export function dialogViewStyle(
  theme: Theme,
  height?: number,
  maxWidth: number = design.layout.dialogMaxWidth,
  paddingVertical?: number,
  contentGap: number = design.space.md,
  keyboardVisible = false,
) {
  return {
    backgroundColor: theme.bg,
    borderRadius: design.radius.dialog,
    borderWidth: 1,
    borderColor: theme.line,
    padding: design.space.lg,
    paddingVertical: paddingVertical ?? design.space.lg,
    height,
    maxHeight: keyboardVisible ? '100%' : '85%',
    gap: contentGap,
    width: '100%',
    maxWidth,
    alignSelf: 'center',
  } as const;
}

export const dialogScrollViewStyle = { flexGrow: 0, flexShrink: 1, width: '100%' } as const;

export const dialogScrollViewContentContainerStyle = { gap: design.space.sm } as const;

export const menuItem = {
  minHeight: design.controlHeight,
  alignItems: 'center',
  paddingHorizontal: 0,
  paddingVertical: design.space.md,
} as const;

export function dialogPanel(theme: Theme) {
  return {
    backgroundColor: theme.surface,
    borderRadius: design.radius.medium,
    padding: design.space.md,
    gap: design.space.sm,
  } as const;
}

export const confirmationMessage = {
  fontFamily: design.font.regular,
  fontSize: design.type.body,
} as const;

export const dialogFooter = { width: '100%' } as const;

export const dialogHeadingViewStyle = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: design.space.sm,
} as const;

const headingInset = {
  paddingLeft: design.touchTarget + design.space.sm - design.space.lg,
} as const;

export function headingRow(showClose: boolean) {
  return [dialogHeadingViewStyle, showClose && headingInset];
}

export const dialogHeadingContent = { flex: 1, minWidth: 0, gap: design.space.xs } as const;

// 제목 스타일 설정.
export function dialogHeadingLabelStyle(size: number = design.type.title) {
  return {
    textAlign: 'center',
    fontSize: size,
    lineHeight: design.lineHeights.title + size - design.type.title,
    fontFamily: design.font.bold,
  } as const;
}

export const dialogHeadingPressableStyle = {
  width: design.touchTarget,
  height: design.touchTarget,
  alignItems: 'center',
  justifyContent: 'center',
  marginRight: -design.space.lg,
} as const;

export const actions = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  alignItems: 'center',
  columnGap: design.space.lg,
  rowGap: design.space.sm,
} as const;

export const action = {
  alignSelf: 'flex-end',
  minHeight: design.touchTarget,
  minWidth: design.touchTarget,
  paddingHorizontal: 0,
  paddingVertical: design.space.sm,
  backgroundColor: 'transparent',
} as const;

export const fixedBody = {
  flexGrow: 0,
  flexShrink: 1,
  minHeight: 0,
  width: '100%',
  gap: design.space.sm,
} as const;

const compactHeadingClose = { marginVertical: -design.space.sm } as const;

// 닫기 아이콘 색 설정.
export function dialogHeadingCloseStyle(compact: boolean) {
  return [dialogHeadingPressableStyle, compact && compactHeadingClose];
}

export const pickerUnit = {
  fontSize: design.type.body,
  lineHeight: design.lineHeights.body,
  fontFamily: design.font.medium,
} as const;

export const pickerInput = {
  ...pickerUnit,
  textAlign: 'center',
  minHeight: design.touchTarget,
  paddingHorizontal: design.space.sm,
  paddingVertical: design.space.sm,
} as const;
