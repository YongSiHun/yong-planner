import type { ExportFormat } from '../../../services/export/types';
import type { TimeFormat } from '../types';
import type { NoteSelectionModel, PlannerGuideModel, PlannerMenuType } from '../types/presentation';
import { DeleteSchedules } from './DeleteSchedules';
import { MonthPicker } from './MonthPicker';
import { PlannerGuide } from './PlannerGuide';
import { PlannerMenu } from './PlannerMenu';
import { TimePicker } from './TimePicker';

// 플래너의 메뉴·가이드·월 선택 대화상자 구성.
export function PlannerDialogs({
  guide,
  selection,
  timeFormat,
  monthPickerOpen,
  month,
  menu,
  exportProgress,
  onCloseMonth,
  onChooseMonth,
  onCloseMenu,
  onShowExport,
  onExport,
}: {
  guide: PlannerGuideModel;
  selection: NoteSelectionModel;
  timeFormat: TimeFormat;
  monthPickerOpen: boolean;
  month: string;
  menu: PlannerMenuType | null;
  exportProgress: string;
  onCloseMonth(): void;
  onChooseMonth(date: string): void;
  onCloseMenu(): void;
  onShowExport(): void;
  onExport(format: ExportFormat): void;
}) {
  return (
    <>
      <SelectionDialogs selection={selection} timeFormat={timeFormat} />
      {monthPickerOpen ? (
        <MonthPicker month={month} onClose={onCloseMonth} onChoose={onChooseMonth} />
      ) : null}
      {guide.guideOpen ? (
        <PlannerGuide
          onClose={guide.closeGuide}
          dontShowAgain={guide.dontShowAgain}
          onDontShowAgainChange={guide.setDontShowAgain}
        />
      ) : null}
      {menu ? (
        <PlannerMenu
          type={menu}
          month={month}
          exportProgress={exportProgress}
          onClose={onCloseMenu}
          onShowExport={onShowExport}
          onExport={onExport}
        />
      ) : null}
    </>
  );
}

// 선택한 일정의 시간·삭제 대화상자 표시.
function SelectionDialogs({
  selection,
  timeFormat,
}: {
  selection: NoteSelectionModel;
  timeFormat: TimeFormat;
}) {
  return (
    <>
      <SelectedTimePicker selection={selection} timeFormat={timeFormat} />
      {selection.deleteCount > 0 ? (
        <DeleteSchedules
          count={selection.deleteCount}
          onCancel={selection.cancelDelete}
          onConfirm={selection.deleteSelected}
        />
      ) : null}
    </>
  );
}

// 선택 상태에 맞게 시간이나 알람 설정 열기.
function SelectedTimePicker({
  selection,
  timeFormat,
}: {
  selection: NoteSelectionModel;
  timeFormat: TimeFormat;
}) {
  const item = selection.timeSource;
  const hasItem = item !== undefined;

  if (!hasItem) {
    return null;
  }

  return (
    <TimePicker
      item={item}
      items={selection.selectedItems}
      alarmSetting={selection.alarmSetting}
      title={selection.alarmSetting ? '알람 설정' : '시간 설정'}
      count={selection.selected.size}
      hasExistingTime={
        selection.alarmSetting ? selection.hasSelectedAlarm : selection.hasSelectedTime
      }
      clearTitle={selection.alarmSetting ? '알람 해제' : '시간 지우기'}
      format={timeFormat}
      onClose={selection.closeTime}
      onSave={selection.saveTime}
    />
  );
}
