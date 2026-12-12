import { useEffect, useRef } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { usePlanner } from '../../../stores/planner';
import { memoExpired } from '../services/trash';
import type { MemoState } from '../types/presentation';

// 경로로 전달된 메모를 편집 화면에 연결.
export function useMemoRoute(state: MemoState) {
  const { memoId, memoKey } = useLocalSearchParams<{ memoId?: string; memoKey?: string }>();
  const handled = useRef<string | undefined>(undefined);
  const { open, openTrash, closeTrash, disabled } = state;
  const requested = typeof memoId === 'string' && memoId.length > 0;
  const key = requested ? JSON.stringify([memoId, memoKey]) : undefined;

  useEffect(() => {
    const pending = key !== undefined && key !== handled.current && !disabled;

    if (!pending) {
      return;
    }
    const memo = findMemo(memoId!);

    handled.current = key;
    const unavailable = memo === undefined;

    if (unavailable) {
      return;
    }
    openMemo(memo, open, openTrash, closeTrash);
  }, [memoId, key, open, openTrash, closeTrash, disabled]);
}

// 경로에 지정된 유효한 메모 조회.
function findMemo(id: string) {
  return usePlanner.getState().data.memos?.find((memo) => memo.id === id && !memoExpired(memo));
}

// 조회한 메모를 편집 상태에 열기.
function openMemo(
  memo: NonNullable<ReturnType<typeof findMemo>>,
  open: MemoState['open'],
  openTrash: () => void,
  closeTrash: () => void,
) {
  const trashed = memo.deletedAt !== undefined;

  const showList = trashed ? openTrash : closeTrash;

  showList();
  open(memo);
}
