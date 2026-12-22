import { design } from '../../../components/ui/tokens';

export const emptyPreview = {
  minHeight: design.rowMinHeight,
  justifyContent: 'center',
  paddingVertical: 7,
} as const;

export const preview = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: 6,
  paddingTop: design.space.xs,
  paddingBottom: design.space.lg,
} as const;

// 드래그 중 복제한 칩의 원래 자리와 폭을 유지.
export function chipWrapper(draggingIndex: number | null | undefined, index: number) {
  return { maxWidth: '100%', flexShrink: 1, opacity: draggingIndex === index ? 0 : 1 } as const;
}
