import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

// 되돌리기 도구 모음의 배치 설정.
export function toolbar(theme: Theme) {
  return {
    flexDirection: 'row',
    justifyContent: 'center',
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: theme.line,
    backgroundColor: theme.bg,
  } as const;
}

// 기록 버튼의 사용 가능 상태에 맞춰 색상 지정.
export function historyAction(disabled: boolean) {
  return {
    width: design.touchTarget,
    height: design.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.35 : 1,
  } as const;
}
