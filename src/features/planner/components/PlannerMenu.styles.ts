import { design } from '../../../components/ui/tokens';

export const items = { gap: design.space.xs } as const;

export const item = {
  minHeight: design.controlHeight,
  alignItems: 'center',
  paddingHorizontal: design.space.sm,
} as const;
