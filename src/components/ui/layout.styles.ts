import type { Theme } from './palette';
import { StyleSheet } from 'react-native';
import { design } from './tokens';

export const layout = StyleSheet.create({
  surface: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: design.space.sm, flexWrap: 'wrap' },
  page: { flex: 1, width: '100%', maxWidth: design.layout.contentMaxWidth, alignSelf: 'center' },
  pageContent: {
    padding: design.layout.pagePadding,
    paddingBottom: design.layout.bottomSpace,
    gap: design.layout.pageGap,
  },
  section: { width: '100%', gap: design.space.sm },
  textAction: { alignItems: 'flex-start', paddingHorizontal: 0 },
});

// 화면 배경과 크기를 테마로 설정.
export function screen(theme: Theme) {
  return { flex: 1, backgroundColor: theme.bg } as const;
}

// 공통 페이지의 너비와 안쪽 여백 설정.
export function themedPage(theme: Theme) {
  return [layout.page, { backgroundColor: theme.bg } as const] as const;
}
