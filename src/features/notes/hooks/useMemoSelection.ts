import { useMemo, useState } from 'react';
import { showDeleteDialog } from '../../../components/ui';
import { toggled } from '../../../utils/selection';
import type { Memo } from '../../planner/types';
import type { MemoOperation } from '../types/presentation';
import { useMemoActions } from './useMemoActions';

const NO_SELECTED_MEMOS: ReadonlySet<string> = new Set();

// 메모 선택과 일괄 삭제 확인 상태 관리.
export function useMemoSelection(
  memos: readonly Memo[],
  { disabled, isRunning, run }: MemoOperation,
  trashOpen: boolean,
) {
  const { deleteMemos, permanentlyDeleteMemos } = useMemoActions();
  const [selectedIds, setSelectedIds] = useState(NO_SELECTED_MEMOS);
  const selected = useMemo(
    () =>
      selectedIds.size === 0
        ? NO_SELECTED_MEMOS
        : new Set(memos.filter((memo) => selectedIds.has(memo.id)).map((memo) => memo.id)),
    [memos, selectedIds],
  );
  const selecting = selected.size > 0;

  // 메모 선택과 삭제 예정 상태 초기화.
  function clearSelection() {
    setSelectedIds(NO_SELECTED_MEMOS);
  }

  // 메모 선택 화면 닫기.
  function cancelSelection() {
    const running = isRunning();

    if (!running) {
      clearSelection();
    }
  }

  // 메모 ID의 선택 여부 전환.
  function toggleSelection(id: string) {
    if (disabled) {
      return;
    }
    setSelectedIds((current) => toggled(current, id));
  }

  // 선택 대상에 맞는 삭제 확인 요청.
  function requestDelete() {
    const cannotDelete = disabled || selected.size === 0;

    if (cannotDelete) {
      return;
    }
    const ids = new Set(selected);

    const message = trashOpen
      ? '선택한 메모 ' + ids.size + '개를 영구 삭제합니다. 삭제 후에는 복구할 수 없어요.'
      : '선택한 메모 ' + ids.size + '개를 휴지통으로 이동합니다. 30일 동안 복구할 수 있어요.';
    const remove = trashOpen ? permanentlyDeleteMemos : deleteMemos;

    showDeleteDialog(
      message,
      () => {
        void run(async () => {
          await remove(ids);
          clearSelection();
        });
      },
      { highlightDelete: true },
    );
  }

  return { selecting, selected, toggleSelection, cancelSelection, clearSelection, requestDelete };
}
