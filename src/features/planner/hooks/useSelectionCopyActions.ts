import { useCallback } from 'react';
import { showToast } from '../../../components/ui';
import { COPY_DUPLICATE_MESSAGE, hasCopyConflict } from '../services/copyTargets';
import { useNoteSelectionStore as ui } from '../../../stores/noteSelection';
import { usePlanner } from '../../../stores/planner';
import { toggled } from '../../../utils/selection';
import { usePlannerActions } from './usePlannerActions';

export function useSelectionCopyActions(clear: () => void) {
  const { copyDailyNotes } = usePlannerActions();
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
  const openTransfer = useCallback((cutting: boolean) => {
    const selected = ui.getState().selected;
    const hasSingleSelection = selected.size > 0;

    if (!hasSingleSelection) {
      return;
    }
    ui.setState({ cutting, copyId: [...selected][0]!, copyDates: new Set(), active: false });
  }, []);
  const openCopy = useCallback(() => openTransfer(false), [openTransfer]);
  const openCut = useCallback(() => openTransfer(true), [openTransfer]);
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
      copyDates: nextTargets(state.copyDates, date, state.cutting),
    });
  }, []);

  return { copySelected, openCopy, openCut, closeCopy, toggleCopyDate };
}

function nextTargets(dates: ReadonlySet<string>, date: string, cutting: boolean) {
  return cutting && !dates.has(date) ? new Set([date]) : toggled(dates, date);
}

function transferError(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
