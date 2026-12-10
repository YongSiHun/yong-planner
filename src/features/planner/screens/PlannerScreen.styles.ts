import { design } from '../../../components/ui/tokens';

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
  minHeight: design.touchTarget + design.space.md * 2,
} as const;
