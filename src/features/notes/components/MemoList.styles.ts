import type { Theme } from '../../../components/ui/palette';
import { design } from '../../../components/ui/tokens';
import { heading as sectionHeading } from '../../../components/ui/settings.styles';

export const page = { flex: 1 } as const;

export const empty = {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  gap: design.space.md,
  padding: design.layout.pagePadding,
} as const;

export const emptyTitle = { ...sectionHeading, marginTop: design.space.sm } as const;

// 목록 내 여백과 빈 상태 배치 설정.
export function listContent(hasAddButton: boolean) {
  return {
    flexGrow: 1,
    paddingBottom: hasAddButton ? design.floatingActionSize + design.layout.pagePadding * 2 : 0,
  } as const;
}

export const listFooter = { flexGrow: 1 } as const;

export const blankSpace = { flex: 1, minHeight: design.touchTarget } as const;

// 하단의 선택 동작 배치 설정.
export function selectionBar(theme: Theme, trashOpen: boolean) {
  return {
    flexDirection: 'row',
    justifyContent: trashOpen ? 'space-between' : 'flex-end',
    backgroundColor: theme.bg,
    borderTopWidth: 1,
    borderTopColor: theme.line,
    paddingHorizontal: design.space.sm,
    paddingTop: design.space.xs,
    paddingBottom: design.space.xs,
  } as const;
}

// 삭제 동작에 위험 색상 적용.
export function deleteAction(disabled: boolean) {
  return {
    paddingHorizontal: design.space.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    minHeight: design.touchTarget,
    paddingVertical: design.space.sm,
    gap: design.space.xs,
    opacity: disabled ? 0.4 : 1,
  } as const;
}

// 선택 개수 글자 스타일 설정.
export function selectionLabel(color: string) {
  return { color, fontFamily: design.font.bold } as const;
}

// 메모 추가 버튼의 위치와 배경 설정.
export function floatingAction(theme: Theme, disabled: boolean) {
  return {
    position: 'absolute',
    right: design.layout.pagePadding,
    bottom: design.layout.pagePadding,
    width: design.floatingActionSize,
    height: design.floatingActionSize,
    borderRadius: design.radius.dialog,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    opacity: disabled ? 0.35 : 1,
    elevation: 4,
  } as const;
}
