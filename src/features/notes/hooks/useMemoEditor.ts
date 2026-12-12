import { useRef, useState } from 'react';
import { showDialog, showDeleteDialog } from '../../../components/ui';
import { memoCloseAction } from '../services/editor';
import { memoFields } from '../services/memo';
import { memoInputError, memoLengthError, memoLimitNotice } from '../services/validation';
import type { Memo } from '../../planner/types';
import type { MemoOperation } from '../types/presentation';
import { useMemoActions } from './useMemoActions';
import { useMemoHistory } from './useMemoHistory';

// 메모 편집 초안·기록·저장 상태 관리.
export function useMemoEditor({ disabled, isRunning, run }: MemoOperation) {
  const draftId = useRef<string | null>(null);
  const actions = useMemoActions();
  const [editing, setEditing] = useState<Memo | null | undefined>();
  const { reset, ...history } = useMemoHistory();
  const { title, content } = history;
  const [editorMenuOpen, setEditorMenuOpen] = useState(false);

  // 선택한 메모나 새 메모를 편집에 로드.
  function open(memo: Memo | null) {
    if (disabled) {
      return;
    }
    const fields = memoFields(memo);

    draftId.current = memo?.id ?? actions.createMemoId();
    setEditing(memo);
    reset(fields);
  }

  // 초안과 편집 UI 상태 초기화.
  function resetEditor() {
    setEditing(undefined);
    reset({ title: '', body: '' });
    setEditorMenuOpen(false);
  }

  // 메모 편집을 닫고 입력 상태 정리.
  function closeEditor() {
    const running = isRunning();

    if (running) {
      return;
    }
    const action = memoCloseAction(editing, { title, body: content });
    const canClose = action === 'close';

    if (canClose) {
      resetEditor();

      return;
    }
    const shouldSave = action === 'save';

    if (shouldSave) {
      void save();

      return;
    }
    showDialog('메모 닫기', '저장하지 않은 내용을 버릴까요?', [
      { text: '계속 작성', style: 'cancel' },
      { text: '버리기', style: 'destructive', onPress: resetEditor },
    ]);
  }

  // 현재 메모 초안을 검증하고 저장.
  async function save() {
    const trashed = editing?.deletedAt !== undefined;

    if (trashed) {
      return;
    }
    // 디스크 저장이 성공한 뒤에만 닫아 실패 시 편집 내용을 유지한다.
    await run(async () => {
      await actions.saveMemo(draftId.current, content, title);
      resetEditor();
    });
  }

  // 편집 중인 메모의 삭제 확인 요청.
  function requestEditorDelete() {
    const cannotDelete = disabled || editing === undefined;

    if (cannotDelete) {
      return;
    }
    const id = editing?.id;
    const message = id
      ? '선택한 메모 1개를 휴지통으로 이동합니다. 30일 동안 복구할 수 있어요.'
      : '작성 중인 메모 1개를 삭제합니다.';

    setEditorMenuOpen(false);
    showDeleteDialog(message, () => {
      void run(async () => {
        await deleteEditingMemo(id);
        resetEditor();
      });
    });
  }

  // 삭제가 확정된 메모를 휴지통으로 이동.
  async function deleteEditingMemo(id: string | undefined) {
    const saved = id !== undefined;

    if (saved) {
      await actions.deleteMemos(new Set([id]));
    }
  }

  // 편집 동작 메뉴 열기.
  function openEditorMenu() {
    if (disabled) {
      return;
    }
    setEditorMenuOpen(true);
  }

  return {
    editing,
    editorMenuOpen,
    open,
    closeEditor,
    save,
    resetEditor,
    ...history,
    openEditorMenu,
    // 편집 동작 메뉴 닫기.
    closeEditorMenu: () => setEditorMenuOpen(false),
    requestEditorDelete,
    validationError: memoInputError(content, title),
    lengthError: memoLengthError(content, title),
    limitNotice: memoLimitNotice(content, title),
  };
}
