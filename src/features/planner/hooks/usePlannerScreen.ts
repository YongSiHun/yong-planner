import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Keyboard } from 'react-native';
import { report, showToast } from '../../../components/ui';
import type { ExportFormat } from '../../../services/export/types';
import { usePlanner } from '../../../stores/planner';
import { usePlannerEditing } from '../../../stores/plannerEditing';
import { useNoteSelectionStore } from '../../../stores/noteSelection';
import { monthDates, today } from '../../../utils/date';
import type { PlannerMenuType } from '../types/presentation';
import { useEditingActions } from './useEditingActions';
import { useNotificationDate } from './useNotificationDate';
import { useSearchDate } from './useSearchDate';
import { useExportActions } from './useExportActions';
import { useHolidays } from './useHolidays';
import { useAsyncOperation } from '../../../hooks/useAsyncOperation';
import { useInlineKeyboard } from '../../../hooks/useInlineKeyboard';
import { useMonthNavigation } from './useMonthNavigation';
import { useNoteSelection } from './useNoteSelection';
import { usePlannerActions } from './usePlannerActions';
import { usePlannerGuide } from './usePlannerGuide';
import { useExitBack } from '../../../hooks/useExitBack';
import { useToday } from './useToday';

// 플래너 화면의 이동·입력·선택·메뉴 상태 조합.
export function usePlannerScreen() {
  const timeFormat = usePlanner((state) => state.data.settings.timeFormat ?? '24h');
  const { flush } = usePlannerActions();
  const { exportMonth } = useExportActions();
  const { busy: exporting, run: runExport } = useAsyncOperation();
  const error = usePlanner((state) => state.error);
  const currentDate = useToday();
  const holidays = useHolidays();
  const {
    month,
    scrollRef,
    showDate,
    handleMonthChange,
    handleContentSizeChange,
    dropLayout,
    handleMeasure,
    handleViewportLayout,
  } = useMonthNavigation();

  // 드래그 중 네이티브 스크롤을 잠그거나 복구.
  const handleChipScrollLock = useCallback(
    (locked: boolean) => {
      scrollRef.current?.setNativeProps({ scrollEnabled: !locked });
    },
    [scrollRef],
  );

  useNotificationDate(showDate);
  useSearchDate(showDate);
  const { keyboardVisible, handleInputFocus, scheduleReveal, handleKeyboardScroll } =
    useInlineKeyboard(scrollRef, month.slice(0, 7));
  const guide = usePlannerGuide();
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const { closePlannerEditor } = useEditingActions();

  useFocusEffect(useCallback(() => closePlannerEditor, [closePlannerEditor]));
  const [menu, setMenu] = useState<PlannerMenuType | null>(null);
  const dates = useMemo(() => monthDates(month), [month]);
  // 일정 선택을 시작하며 입력 편집 종료.
  const beginSelection = useCallback(() => {
    Keyboard.dismiss();
    closePlannerEditor();
  }, [closePlannerEditor]);
  const selection = useNoteSelection(beginSelection);
  const { clear: clearSelection, setActionGroup } = selection;
  // 뒤로 갈 때 편집·메뉴·선택을 순서대로 닫음.
  const handleBack = useCallback(() => {
    const editing = usePlannerEditing.getState().date !== null;

    if (editing) {
      closePlannerEditor();

      return true;
    }
    const selected = useNoteSelectionStore.getState();
    const groupOpen = selected.actionGroup !== null;
    const hasSelection = selected.active || selected.copyId !== null;

    if (groupOpen) {
      setActionGroup(null);

      return true;
    }

    if (hasSelection) {
      clearSelection();

      return true;
    }

    return false;
  }, [clearSelection, closePlannerEditor, setActionGroup]);

  useExitBack(handleBack);
  // 화면 여백 동작으로 선택 상태 초기화.
  const dismissSelection = useCallback(() => {
    Keyboard.dismiss();
    const active = useNoteSelectionStore.getState().active;

    if (active) {
      clearSelection();
    }
  }, [clearSelection]);

  // 실패한 플래너 저장 다시 실행.
  function handleRetrySave() {
    void flush().catch(report);
  }

  // 현재 날짜로 플래너 이동.
  function handleToday() {
    Keyboard.dismiss();
    selection.clear();
    showDate(today());
  }

  // 선택한 월 형식을 비동기로 내보내고 결과 안내.
  function handleExport(format: ExportFormat) {
    return runExport(async () => {
      setMenu(null);
      await exportMonth(month, format);
      const copied = format === 'clipboard';

      if (copied) {
        showToast('이 달 일정을 복사했어요.');
      }
    });
  }

  return {
    timeFormat,
    error,
    currentDate,
    holidays,
    month,
    scrollRef,
    showDate,
    handleMonthChange,
    handleContentSizeChange,
    dropLayout,
    handleMeasure,
    handleViewportLayout,
    handleChipScrollLock,
    keyboardVisible,
    handleInputFocus,
    scheduleReveal,
    handleKeyboardScroll,
    guide,
    monthPickerOpen,
    setMonthPickerOpen,
    closePlannerEditor,
    menu,
    setMenu,
    exporting,
    dates,
    selection,
    dismissSelection,
    handleRetrySave,
    handleToday,
    handleExport,
  };
}
