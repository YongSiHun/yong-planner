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
  // 메모를 열면서 편집 기록 초기화.
  const reset = useCallback((fields: MemoDraft) => setHistory(createMemoHistory(fields)), []);
  // 메모 제목 변경을 기록에 반영.
  const setTitle = useCallback((title: string) => {
    setHistory((previous) => changeMemoHistory(previous, { title }));
  }, []);
  // 메모 본문 변경을 기록에 반영.
  const setContent = useCallback((body: string) => {
    setHistory((previous) => changeMemoHistory(previous, { body }));
  }, []);
  // 이전 편집 상태로 되돌림.
  const undo = useCallback(() => setHistory(undoMemoHistory), []);
  // 되돌린 편집 상태를 다시 적용.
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
