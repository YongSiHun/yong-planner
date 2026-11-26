import { useCallback, useState } from 'react';
import type { MemoDraft } from '../services/memo';
import {
  changeMemoHistory,
  createMemoHistory,
  redoMemoHistory,
  undoMemoHistory,
} from '../services/history';

// 전이 규칙은 순수 함수가 맡고, 이 훅은 React 상태와 안정적인 명령 참조만 제공한다.
export function useMemoHistory() {
  const [history, setHistory] = useState(createMemoHistory);
  const reset = useCallback((fields: MemoDraft) => setHistory(createMemoHistory(fields)), []);
  const setTitle = useCallback((title: string) => {
    setHistory((previous) => changeMemoHistory(previous, { title }));
  }, []);
  const setContent = useCallback((body: string) => {
    setHistory((previous) => changeMemoHistory(previous, { body }));
  }, []);
  const undo = useCallback(() => setHistory(undoMemoHistory), []);
  const redo = useCallback(() => setHistory(redoMemoHistory), []);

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
