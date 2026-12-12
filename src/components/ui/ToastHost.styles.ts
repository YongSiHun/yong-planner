import type { Theme } from './palette';
import { design } from './tokens';

// 안전 영역을 고려해 토스트 위치 설정.
export function position(bottom: number) {
  return {
    position: 'absolute',
    bottom: bottom + design.space.lg,
    left: design.space.lg,
    right: design.space.lg,
    alignItems: 'center',
    zIndex: 100,
    elevation: 20,
  } as const;
}

// 토스트 문구의 배경과 글자 스타일 설정.
export function message(theme: Theme) {
  return {
    backgroundColor: theme.text,
    color: theme.bg,
    fontFamily: design.font.medium,
    fontSize: design.type.body,
    lineHeight: design.lineHeight,
    borderRadius: design.radius.medium,
    paddingHorizontal: design.space.lg,
    paddingVertical: design.space.sm,
    maxWidth: design.layout.dialogMaxWidth,
    overflow: 'hidden',
  } as const;
}
