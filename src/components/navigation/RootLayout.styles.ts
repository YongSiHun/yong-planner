import { AppHeader } from './AppHeader';
import type { Theme } from '../ui/palette';
import { design } from '../ui/tokens';

// 로딩 표시를 가운데 정렬.
export function loadingScreenViewStyle(theme: Theme) {
  return {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: theme.bg,
  } as const;
}

// 앱 스택 배경과 전환 옵션 설정.
export function rootNavigationStackScreenOptions(theme: Theme) {
  return {
    header: AppHeader,
    headerStyle: { backgroundColor: theme.bg } as const,
    headerTintColor: theme.accent,
    headerTitleStyle: {
      fontFamily: design.font.bold,
      fontWeight: 'normal',
      fontSize: design.type.title + 1,
      lineHeight: design.lineHeights.title,
    } as const,
    contentStyle: { backgroundColor: theme.bg } as const,
    headerShadowVisible: false,
  } as const;
}

// 테마에 맞는 상태 표시줄 스타일 선택.
export function rootLayoutStatusBarStyle(isDarkTheme: boolean) {
  return isDarkTheme ? 'light' : 'dark';
}

export const splashImage = { width: 240, maxWidth: '100%', height: 240 } as const;
