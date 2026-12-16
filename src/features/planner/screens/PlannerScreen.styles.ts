import { design } from '../../../components/ui/tokens';

// 하단 동작 영역에 일정이 가리지 않도록 여백 확보.
export function plannerScreenScrollViewContentContainerStyle(footerHeight = 0) {
  return {
    paddingHorizontal: design.space.xs,
    paddingBottom: Math.max(footerHeight, design.touchTarget) + design.space.md * 2,
  } as const;
}

export const footerOverlay = {
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  justifyContent: 'flex-end',
  minHeight: design.touchTarget + design.space.md * 2,
} as const;
