import type { MemoDraft } from './memo';

// 긴 메모의 전체 문자열을 보관하므로 이력 개수에 상한을 둔다.
export const MEMO_HISTORY_LIMIT = 100;

export interface MemoHistory {
  readonly past: readonly MemoDraft[];
  readonly present: MemoDraft;
  readonly future: readonly MemoDraft[];
}

export function createMemoHistory(present: MemoDraft = { title: '', body: '' }): MemoHistory {
  return { past: [], present, future: [] };
}

export function changeMemoHistory(history: MemoHistory, fields: Partial<MemoDraft>): MemoHistory {
  const present = { ...history.present, ...fields };
  const unchanged =
    present.title === history.present.title && present.body === history.present.body;

  // Native 입력이 같은 값을 재전송해도 redo 이력과 React 상태의 참조를 유지한다.
  if (unchanged) {
    return history;
  }

  return {
    past: [...history.past.slice(-(MEMO_HISTORY_LIMIT - 1)), history.present],
    present,
    future: [],
  };
}

export function undoMemoHistory(history: MemoHistory): MemoHistory {
  const present = history.past.at(-1);

  if (!present) {
    return history;
  }

  return {
    past: history.past.slice(0, -1),
    present,
    future: [history.present, ...history.future],
  };
}

export function redoMemoHistory(history: MemoHistory): MemoHistory {
  const present = history.future[0];

  if (!present) {
    return history;
  }

  return {
    past: [...history.past, history.present],
    present,
    future: history.future.slice(1),
  };
}
