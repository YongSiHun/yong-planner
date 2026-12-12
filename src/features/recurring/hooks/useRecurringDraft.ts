import { usePreventRemove } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Keyboard } from 'react-native';
import { showDeleteDialog, showDialog } from '../../../components/ui';
import { useAsyncOperation } from '../../../hooks/useAsyncOperation';
import { usePlanner } from '../../../stores/planner';
import { usePlannerActions } from '../../planner/hooks/usePlannerActions';
import type { RecurringPlan } from '../../planner/types';
import { recurringDraftError } from '../services/presentation';

// 반복 일정 초안의 검증·저장·이탈 확인 관리.
export function useRecurringDraft(initial: RecurringPlan, onClose: () => void) {
  const [draft, setDraft] = useState(initial);
  const changed = JSON.stringify(draft) !== JSON.stringify(initial);
  const unavailable = usePlanner((state) => !state.ready || state.restoring);
  const { busy, isRunning, run } = useAsyncOperation(unavailable);
  const disabled = busy || unavailable;
  const { saveRecurring, deleteRecurring, flush } = usePlannerActions();
  const existing = initial.title.length > 0;
  const error = recurringDraftError(draft);

  // 선택한 양식 필드를 초안에 병합.
  function change(patch: Partial<RecurringPlan>) {
    setDraft((previous) => ({ ...previous, ...patch }));
  }

  // 편집 내용을 버리기 전 확인 요청.
  function closeWithConfirmation(close: () => void) {
    const running = isRunning();

    if (running) {
      return;
    }
    if (!changed) {
      close();

      return;
    }
    showDialog('반복 일정 닫기', '저장하지 않은 변경 사항을 버릴까요?', [
      { text: '계속 편집', style: 'cancel' },
      { text: '버리기', style: 'destructive', onPress: close },
    ]);
  }

  usePreventRemove(changed || busy, ({ repeat }) => {
    closeWithConfirmation(() => {
      onClose();
      repeat();
    });
  });

  // 검증된 반복 일정을 저장하고 저장 완료를 기다림.
  function save() {
    if (error) {
      return;
    }

    return run(async () => {
      Keyboard.dismiss();
      saveRecurring({ ...draft, title: draft.title.trim() });
      await flush();
      onClose();
    });
  }

  // 반복 일정 전체 삭제 확인 요청.
  function requestDelete() {
    Keyboard.dismiss();
    showDeleteDialog('이 반복 일정과 날짜별 변경 사항을 모두 삭제해요.', () => {
      void run(async () => {
        deleteRecurring(initial.id);
        await flush();
        onClose();
      });
    });
  }

  return {
    draft,
    existing,
    error,
    changed,
    disabled,
    busy,
    change,
    save,
    // 변경 여부에 따라 양식을 닫거나 이탈 확인.
    close: () => closeWithConfirmation(onClose),
    requestDelete,
  };
}
