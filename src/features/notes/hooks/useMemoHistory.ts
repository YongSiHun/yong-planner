import { useCallback, useRef, useState } from 'react';
import type { MemoDraft } from '../services/memo';
import {
  changeMemoHistory,
  createMemoHistory,
  redoMemoHistory,
  undoMemoHistory,
} from '../services/history';

// 전이 규칙은 순수 함수가 맡고, 이 훅은 React 상태와 안정적인 명령 참조만 제공한다.
export function useMemoHistory(onChange?: (draft: MemoDraft) => void) {
  const [history, setHistory] = useState(createMemoHistory);
  const current = useRef(history);
  const apply = useCallback(
    (next: typeof history) => {
      const unchanged = next === current.current;

      if (unchanged) {
        return;
      }
      current.current = next;
      setHistory(next);
      onChange?.(next.present);
    },
    [onChange],
  );
  // 메모를 열면서 편집 기록 초기화.
  const reset = useCallback((fields: MemoDraft) => {
    current.current = createMemoHistory(fields);
    setHistory(current.current);
  }, []);
  // 메모 제목 변경을 기록에 반영.
  const setTitle = useCallback(
    (title: string) => {
      apply(changeMemoHistory(current.current, { title }));
    },
    [apply],
  );
  // 메모 본문 변경을 기록에 반영.
  const setContent = useCallback(
    (body: string) => {
      apply(changeMemoHistory(current.current, { body }));
    },
    [apply],
  );
  // 이전 편집 상태로 되돌림.
  const undo = useCallback(() => apply(undoMemoHistory(current.current)), [apply]);
  // 되돌린 편집 상태를 다시 적용.
  const redo = useCallback(() => apply(redoMemoHistory(current.current)), [apply]);

  return {
    title: history.present.title,
    content: history.present.body,
    setTitle,
    setContent,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo,
    redo,
    reset,
  };
}
