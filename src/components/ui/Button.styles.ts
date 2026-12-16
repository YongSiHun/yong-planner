import type { ViewStyle } from 'react-native';
import type { Theme } from './palette';
import { design, lineHeightForSize } from './tokens';

// 선택·위험·간결 상태에 맞춰 버튼을 꾸밈.
export function button(
  compact: boolean,
  selected: boolean,
  theme: Theme,
  disabled: boolean,
  style: ViewStyle | undefined,
) {
  return ({ pressed }: import('react-native').PressableStateCallbackType) =>
    [
      {
        minHeight: design.touchTarget,
        maxWidth: '100%',
        minWidth: design.touchTarget,
        paddingHorizontal: compact ? design.space.sm : design.space.md,
        paddingVertical: compact ? design.space.xs : design.space.sm,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: design.radius.medium,
        backgroundColor: selected ? theme.selected : 'transparent',
        opacity: getButtonOpacity(disabled, pressed),
      } as const,
      style,
    ] as const;
}

// 버튼 상태에 맞는 텍스트 스타일 설정.
export function buttonLabel(
  textColor: string | undefined,
  danger: boolean,
  theme: Theme,
  labelSize: number | undefined,
  selected: boolean,
  bold: boolean,
  inDialog = false,
  dialogDanger = false,
) {
  const fontSize = labelSize ?? design.type.action;

  return {
    color: getButtonLabelColor(textColor, danger, theme, inDialog, dialogDanger),
    textAlign: 'center',
    fontSize,
    lineHeight: lineHeightForSize(fontSize),
    fontFamily: selected || bold ? design.font.bold : design.font.medium,
  } as const;
}

// 눌림과 비활성 상태의 투명도 결정.
function getButtonOpacity(isDisabled: boolean, isPressed: boolean): number {
  if (isDisabled) {
    return 0.4;
  }
  if (isPressed) {
    return 0.6;
  }

  return 1;
}

function getButtonLabelColor(
  textColor: string | undefined,
  danger: boolean,
  theme: Theme,
  inDialog: boolean,
  dialogDanger: boolean,
) {
  if (inDialog) {
    return dialogDanger ? theme.red : theme.accent;
  }

  return textColor ?? (danger ? theme.red : theme.accent);
}
