import { AppState } from 'react-native';
import type { MemoDraft } from '../services/memo';
import { useCallback, useEffect, useRef, useState } from 'react';
import { report, showDialog, showDeleteDialog, showToast } from '../../../components/ui';
import { memoCloseAction, recoverableMemoDraft } from '../services/editor';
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
  const pending = useRef<MemoDraft | null>(null);
  const checkpoint = useCallback(
    (draft: MemoDraft) => {
      const id = draftId.current;

      const inactive = !id || editing === undefined || editing?.deletedAt !== undefined;

      if (inactive) {
        return;
      }
      pending.current = recoverableMemoDraft(editing, draft);
      try {
        actions.checkpointMemo(id, pending.current);
      } catch (error) {
        report(error);
      }
    },
    [actions, editing],
  );
  const { reset, ...history } = useMemoHistory(checkpoint);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      const draft = pending.current;
      const id = draftId.current;

      const skip = state === 'active' || !id || !draft;

      if (skip) {
        return;
      }
      void run(async () => {
        const saved = await actions.saveMemo(id, draft.body, draft.title);

        const switched = draftId.current !== id;

        if (switched) {
          return;
        }
        setEditing(saved);
        const unchanged = pending.current === draft;

        if (unchanged) {
          pending.current = null;
          actions.discardMemoDraft(id);
        }
      });
    });

    return () => subscription.remove();
  }, [actions, run]);
  const { title, content } = history;

  // 선택한 메모나 새 메모를 편집에 로드.
  function open(memo: Memo | null) {
    if (disabled) {
      return;
    }
    const fields = memoFields(memo);

    pending.current = null;
    draftId.current = memo?.id ?? actions.createMemoId();
    setEditing(memo);
    reset(fields);
  }

  // 초안과 편집 UI 상태 초기화.
  function resetEditor() {
    const id = draftId.current;
    const discard = id && pending.current;

    if (discard) {
      actions.discardMemoDraft(id);
    }
    pending.current = null;
    draftId.current = null;
    setEditing(undefined);
    reset({ title: '', body: '' });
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
      void save(true);

      return;
    }
    showDialog('메모 닫기', '작성한 메모를 저장할까요?', [
      { text: '버리기', style: 'destructive', onPress: resetEditor },
      { text: '저장', onPress: () => void save() },
    ]);
  }

  // 현재 메모 초안을 검증하고 저장.
  async function save(notify = false) {
    const trashed = editing?.deletedAt !== undefined;

    if (trashed) {
      return;
    }
    // 디스크 저장이 성공한 뒤에만 닫아 실패 시 편집 내용을 유지한다.
    await run(async () => {
      await actions.saveMemo(draftId.current, content, title);
      resetEditor();
      if (notify) {
        showToast('저장되었습니다');
      }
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

  return {
    editing,
    open,
    closeEditor,
    save,
    resetEditor,
    ...history,
    requestEditorDelete,
    validationError: memoInputError(content, title),
    lengthError: memoLengthError(content, title),
    limitNotice: memoLimitNotice(content, title),
  };
}
