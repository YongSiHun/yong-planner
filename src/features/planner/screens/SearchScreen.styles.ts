import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';

export const searchBox = { padding: design.layout.pagePadding } as const;
export const queryInput = { paddingRight: design.touchTarget + design.space.lg * 2 } as const;
export const queryActions = {
  position: 'absolute',
  right: design.layout.pagePadding + design.space.xs,
  top: 0,
  bottom: 0,
  flexDirection: 'row',
  alignItems: 'center',
} as const;
export const list = { flexGrow: 1, paddingBottom: 32 } as const;
export const empty = {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  padding: design.layout.pageGap,
} as const;
export const resultContent = { flex: 1, gap: 8 } as const;
export const date = { fontSize: design.type.small } as const;
// 검색 빈 상태의 글꼴과 색 설정.
export function emptyLabel(theme: Theme) {
  return { color: theme.muted, textAlign: 'center', fontFamily: design.font.regular } as const;
}

// 검색 결과 그룹 제목 스타일 설정.
export function sectionTitle(theme: Theme) {
  return {
    paddingHorizontal: design.layout.pagePadding,
    paddingVertical: 10,
    backgroundColor: theme.surface,
    color: theme.accent,
    fontFamily: design.font.medium,
    lineHeight: design.lineHeights.small,
    fontSize: design.type.small,
  } as const;
}
// 검색 결과 행의 터치 영역과 경계 설정.
export function result(theme: Theme, disabled: boolean) {
  return {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: design.layout.pagePadding,
    paddingVertical: design.space.lg,
    gap: design.space.md,
    opacity: disabled ? 0.6 : 1,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
  } as const;
}
// 검색 결과 제목과 보조 설명 배치 설정.
export function content(theme: Theme) {
  return {
    color: theme.text,
    fontFamily: design.font.regular,
    fontSize: design.type.body,
    lineHeight: design.lineHeights.body,
  } as const;
}
