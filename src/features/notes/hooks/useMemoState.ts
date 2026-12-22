import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { useMemo, useState } from 'react';
import { usePlanner } from '../../../stores/planner';
import { useAsyncOperation } from '../../../hooks/useAsyncOperation';
import { visibleMemos } from '../services/list';
import type { MemoState } from '../types/presentation';
import { useMemoActions } from './useMemoActions';
import { useMemoEditor } from './useMemoEditor';
import { useMemoSelection } from './useMemoSelection';

// 메모 조회와 목록·편집·휴지통 동작 연결.
export function useMemoState(): MemoState {
  const sort = usePlanner((state) => state.data.settings?.memoSort ?? 'updated-desc');
  const data = usePlanner((state) => state.data.memos);
  const unavailable = usePlanner((state) => state.restoring || !state.ready);
  const error = usePlanner((state) => state.error);
  const [trashOpen, setTrashOpen] = useState(false);
  const [listMenuOpen, setListMenuOpen] = useState(false);
  const memos = useMemo(
    () => visibleMemos(data ?? [], trashOpen, undefined, sort),
    [data, trashOpen, sort],
  );
  const operation = useAsyncOperation(unavailable);
  const disabled = operation.busy || unavailable;
  const access = { ...operation, disabled };
  const { resetEditor, ...editor } = useMemoEditor(access);
  const { clearSelection, ...selection } = useMemoSelection(memos, access, trashOpen);
  const { restoreMemos, setMemoSort } = useMemoActions();

  // 휴지통 목록을 열고 선택 초기화.
  function showTrash(open: boolean) {
    setListMenuOpen(false);
    selection.cancelSelection();
    setTrashOpen(open);
  }

  // 선택된 휴지통 메모를 복원.
  async function restore() {
    const ids = editor.editing?.id ? new Set([editor.editing.id]) : selection.selected;

    await operation.run(async () => {
      await restoreMemos(ids);
      resetEditor();
      clearSelection();
    });
  }

  return {
    keyboardVisible: useKeyboardVisible(),
    ...editor,
    ...selection,
    memos,
    sort,
    setSort: setMemoSort,
    error,
    disabled,
    busy: operation.busy,
    trashOpen,
    listMenuOpen,
    restore,
    // 휴지통 진입 동작 연결.
    openTrash: () => showTrash(true),
    // 휴지통을 닫고 메모 목록 복귀.
    closeTrash: () => showTrash(false),
    // 메모 목록 동작 메뉴 열기.
    openListMenu: () => setListMenuOpen(true),
    // 메모 목록 동작 메뉴 닫기.
    closeListMenu: () => setListMenuOpen(false),
  };
}
