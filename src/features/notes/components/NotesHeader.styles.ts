import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';
import { title as headerTitle } from '../../../components/navigation/AppHeader.styles';

// 메모 제목 입력창의 글꼴과 폭 설정.
export function titleInput(theme: Theme) {
  return {
    ...headerTitle(theme),
    width: '100%',
    minHeight: design.touchTarget,
    paddingVertical: 0,
    paddingHorizontal: design.space.xs,
  } as const;
}

export const heading = headerTitle;
