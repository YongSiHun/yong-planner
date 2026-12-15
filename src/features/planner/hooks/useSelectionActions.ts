import { router } from 'expo-router';
import { selectedDailyItems } from '../services/selectionProjection';
import { addDays } from 'date-fns';
import { dateKey, parseDate } from '../../../utils/date';
import { showToast } from '../../../components/ui';
import { useCallback } from 'react';
import { emptySelection, useNoteSelectionStore as ui } from '../../../stores/noteSelection';
import { usePlanner } from '../../../stores/planner';
import { dailyNoteItems } from '../services/note';
import { toggled } from '../../../utils/selection';
import type { SelectionActionGroup } from '../types/presentation';
import { usePlannerActions } from './usePlannerActions';
import { useSelectionCopyActions } from './useSelectionCopyActions';
import { useSelectionTimeActions } from './useSelectionTimeActions';

// 선택 메뉴의 활성 동작 그룹 갱신.
function setActionGroup(group: SelectionActionGroup | null) {
  ui.setState({ actionGroup: group });
}

// 백업에서 허용하는 최대 길이의 ID도 반복 규칙으로 저장 가능하게 유지.
function repeatSource() {
  const { selected } = ui.getState();
  const data = usePlanner.getState().data;
  const item = selectedDailyItems(data.dailyPlanItems, selected)[0];
  const unavailable = selected.size !== 1 || !item;

  if (unavailable) {
    return null;
  }
  const prefixed = 'repeat-' + item.id;
  const id = prefixed.length <= 200 ? prefixed : item.id;
  const existing = data.recurringPlans.some((plan) => plan.id === id);

  return { item, id, existing };
}

// 선택된 일정의 시간·이동·삭제 명령 구성.
export function useSelectionActions(onBegin: () => void) {
  const { saveRecurring, deleteDailyNotes, setDailyImportant, commitPlannerChanges } =
    usePlannerActions();
  // 일정 선택과 하위 동작 상태 초기화.
  const clear = useCallback(() => ui.setState(emptySelection()), []);
  const copy = useSelectionCopyActions(clear);
  const time = useSelectionTimeActions(clear);
  // 지정 날짜의 일정 선택 여부 전환.
  const toggle = useCallback(
    (date: string, index: number, begin = false) => {
      commitPlannerChanges();
      const item = dailyNoteItems(usePlanner.getState().data, date)[index];
      const hasItem = item !== undefined;

      if (!hasItem) {
        return;
      }
      const selected = toggled(ui.getState().selected, item.id, begin);
      const hasSelection = selected.size > 0;

      if (!hasSelection) {
        clear();

        return;
      }
      const starting = !ui.getState().active;

      if (starting) {
        onBegin();
      }
      ui.setState({ active: true, selected });
    },
    [clear, onBegin, commitPlannerChanges],
  );
  // 삭제가 확인된 일정 목록 삭제.
  const deleteSelected = useCallback(() => {
    const pending = ui.getState().deleteIds;
    const hasPending = pending !== null;

    if (!hasPending) {
      return;
    }
    deleteDailyNotes(pending);
    clear();
  }, [clear, deleteDailyNotes]);

  return {
    ...copy,
    // 기존 규칙의 종료일, 예외, 제목을 새 기본값으로 덮어쓰지 않는다.
    openRepeat: useCallback(() => {
      const source = repeatSource();

      if (!source) {
        return;
      }
      const { existing, id } = source;

      if (existing) {
        clear();
        router.push({ pathname: '/recurring', params: { id } });

        return;
      }
      setActionGroup('repeat');
    }, [clear]),
    // 첫날의 알람과 중요 표시를 보존하고 이후 일정만 반복.
    repeat: useCallback(
      (days: number[]) => {
        const source = repeatSource();
        const unavailable = !source || source.existing;

        if (unavailable) {
          return;
        }
        const { id, item } = source;

        try {
          saveRecurring({
            id,
            title: item.content,
            time: item.time ?? null,
            startDate: dateKey(addDays(parseDate(item.date), 1)),
            endDate: null,
            weekdays: days,
            holidayPolicy: 'include',
          });
          clear();
          showToast('반복 일정을 저장했어요.');
        } catch (error) {
          showToast(String(error));
        }
      },
      [clear, saveRecurring],
    ),
    ...time,
    clear,
    setActionGroup,
    // 해당 달의 일정을 모두 선택.
    selectAll: useCallback(
      (month: string) => {
        commitPlannerChanges();
        const items = usePlanner.getState().data.dailyPlanItems;
        const selected = new Set(
          items
            .filter((item) => item.date.slice(0, 7) === month.slice(0, 7))
            .map((item) => item.id),
        );
        const hasSelection = selected.size > 0;

        if (!hasSelection) {
          return;
        }
        onBegin();
        ui.setState({ ...emptySelection(), active: true, selected });
      },
      [onBegin, commitPlannerChanges],
    ),
    // 선택 일정의 중요 상태를 일괄 변경.
    toggleImportant: useCallback(() => {
      const selected = ui.getState().selected;
      const items = selectedDailyItems(usePlanner.getState().data.dailyPlanItems, selected);
      const important = items.some((item) => !item.important);

      setDailyImportant(selected, important);
      clear();
    }, [clear, setDailyImportant]),
    toggle,
    deleteSelected,
    // 선택된 일정의 삭제 확인 시작.
    requestDelete: useCallback(
      () => ui.setState({ deleteIds: new Set(ui.getState().selected) }),
      [],
    ),
    // 일정 삭제 확인 취소.
    cancelDelete: useCallback(() => ui.setState({ deleteIds: null }), []),
  };
}
