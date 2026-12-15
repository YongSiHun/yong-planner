import { useCallback } from 'react';
import { showToast } from '../../../components/ui';
import { COPY_DUPLICATE_MESSAGE, hasCopyConflict } from '../services/copyTargets';
import { useNoteSelectionStore as ui } from '../../../stores/noteSelection';
import { usePlanner } from '../../../stores/planner';
import { toggled } from '../../../utils/selection';
import { usePlannerActions } from './usePlannerActions';

// 선택 일정의 복사와 날짜 이동 상태 관리.
export function useSelectionCopyActions(clear: () => void) {
  const { copyDailyNotes } = usePlannerActions();
  // 선택 일정 내용을 클립보드에 복사.
  const copySelected = useCallback(() => {
    const { copyId, copyDates, cutting } = ui.getState();
    const missingSource = copyId === null;

    const fallback = cutting ? '일정을 이동하지 못했어요.' : '일정을 복사하지 못했어요.';

    if (missingSource) {
      return;
    }
    try {
      copyDailyNotes(ui.getState().selected, [...copyDates].sort(), cutting);
      clear();
    } catch (error) {
      showToast(transferError(error, fallback));
    }
  }, [clear, copyDailyNotes]);
  // 지정한 방식으로 대상 날짜 선택 시작.
  const openTransfer = useCallback((cutting: boolean) => {
    const selected = ui.getState().selected;
    const hasSelection = selected.size > 0;

    if (!hasSelection) {
      return;
    }
    ui.setState({
      cutting,
      copyId: selected.values().next().value!,
      copyDates: new Set(),
      active: false,
    });
  }, []);
  // 복사할 날짜 선택 열기.
  const openCopy = useCallback(() => openTransfer(false), [openTransfer]);
  // 이동할 날짜 선택 열기.
  const openCut = useCallback(() => openTransfer(true), [openTransfer]);
  // 대상 날짜 선택을 닫고 선택 상태 복원.
  const closeCopy = useCallback(
    () =>
      ui.setState({
        cutting: false,
        copyId: null,
        copyDates: new Set(),
        active: ui.getState().selected.size > 0,
      }),
    [],
  );
  // 복사·이동 대상 날짜의 선택 여부 전환.
  const toggleCopyDate = useCallback((date: string) => {
    const state = ui.getState();
    const conflict =
      !state.copyDates.has(date) &&
      hasCopyConflict(usePlanner.getState().data, state.selected, date);

    const message = state.cutting
      ? '이미 같은 일정이 있는 날짜에는 이동할 수 없어요.'
      : COPY_DUPLICATE_MESSAGE;

    if (conflict) {
      showToast(message);

      return;
    }
    ui.setState({
      copyDates: toggled(state.copyDates, date),
    });
  }, []);

  return { copySelected, openCopy, openCut, closeCopy, toggleCopyDate };
}

// 선택된 일정과 대상 날짜의 충돌 안내.
function transferError(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
