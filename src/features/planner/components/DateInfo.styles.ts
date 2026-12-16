import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const dateInfoViewStyle = { paddingBottom: design.space.sm } as const;

// 날짜 세부 정보의 레이아웃 설정.
export { dialogPanel as dateInfoViewStyle2 } from '../../../components/ui/Dialog.styles';

// 공휴일 이름에 테마 색상 적용.
export function dateInfoLabelStyle(theme: Theme) {
  return {
    fontSize: design.type.body,
    lineHeight: design.lineHeight,
    fontFamily: design.font.bold,
    color: theme.text,
  } as const;
}
