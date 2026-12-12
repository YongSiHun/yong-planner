import { useEffect } from 'react';
import type { MemoShortcutModel } from '../types/presentation';

// 본문 변경은 구독 조건이 아니다. 안정적인 명령 참조로 리스너 재등록을 피한다.
export function useMemoShortcuts({ editing, disabled, undo, redo }: MemoShortcutModel) {
  useEffect(() => {
    const inactive =
      editing === undefined ||
      disabled ||
      Boolean(editing?.deletedAt) ||
      typeof document === 'undefined';

    if (inactive) {
      return;
    }
    // 메모 편집 단축키의 대상 명령 실행.
    const onKeyDown = (event: KeyboardEvent) => {
      const action = shortcutAction(event);
      const shouldUndo = action === 'undo';
      const shouldRedo = action === 'redo';

      if (shouldUndo) {
        event.preventDefault();
        undo();
      }
      if (shouldRedo) {
        event.preventDefault();
        redo();
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [editing, disabled, undo, redo]);
}

// 키 조합에 대응하는 편집 명령 판별.
function shortcutAction(event: KeyboardEvent) {
  const modifier = event.ctrlKey || event.metaKey;

  if (!modifier) {
    return;
  }
  const key = event.key.toLowerCase();
  const actions: Record<string, 'undo' | 'redo'> = {
    z: event.shiftKey ? 'redo' : 'undo',
    y: 'redo',
  };

  return actions[key];
}
