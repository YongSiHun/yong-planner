import { memo, useCallback, useMemo, useState } from 'react';
import {
  Keyboard,
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useNoteSelectionStore } from '../../../stores/noteSelection';
import { Button, report, useTheme } from '../../../components/ui';
import { usePlannerActions } from '../hooks/usePlannerActions';
import type { DayRowProps } from '../types/presentation';
import { DateInfo } from './DateInfo';
import { DayDate } from './DayDate';
import * as styles from './DayRow.styles';
import { DraggableSchedulePreview } from './DraggableSchedulePreview';
import { RecurringNote } from './RecurringNote';
import { ScheduleInput } from './ScheduleInput';
import { areDayRowsEqual } from '../services/dayRowComparison';

// 날짜별 일정 표시·편집·반복 예외를 배치.
export const DayRow = memo(function DayRow({
  date,
  note,
  noteIds,
  noteTimes = [],
  noteImportant = [],
  noteAlarms = [],
  timeFormat = '24h',
  selectedIds,
  selecting,
  copying,
  copyTarget,
  copySourceDate,
  onCopyDate,
  onSelect,
  onOutsidePress,
  dropLayout,
  onChipScrollLock,
  recurring,
  exceptions,
  holidayName,
  isToday,
  isEditing,
  onEdit,
  onFinish,
  onMeasure,
  onInputFocus,
  onInputLayout,
}: DayRowProps) {
  const theme = useTheme();
  const { saveException, moveDailyNote } = usePlannerActions();
  // 선택된 일정을 드롭 경계로 이동.
  const handleMove = useCallback(
    (from: number, boundary: number, destination: string) => {
      const selected = useNoteSelectionStore.getState().selected;
      const canDrop = selected.has(noteIds[from]!);

      if (!canDrop) {
        return;
      }
      try {
        moveDailyNote(date, from, boundary, destination, selected);
      } catch (error) {
        report(error);
      }
    },
    [date, moveDailyNote, noteIds],
  );
  const [infoOpen, setInfoOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [initialSlot, setInitialSlot] = useState<number | undefined>();
  const selectedIndexes = useMemo(
    () => selectedChipIndexes(noteIds, selectedIds),
    [noteIds, selectedIds],
  );
  const [initialIndex, setInitialIndex] = useState<number | undefined>();

  // 지정한 칩을 일정 편집창에서 열기.
  function startEditing(index?: number) {
    setInitialSlot(undefined);
    setInitialIndex(index);
    onEdit(date);
  }

  // 지정한 칩 경계에 새 일정 입력창 열기.
  function startInsertion(boundary: number) {
    setInitialSlot(boundary);
    setInitialIndex(undefined);
    onEdit(date);
  }

  // 복사 대상을 지정하거나 편집 포커스 해제.
  function handleDayPress() {
    if (copying) {
      onCopyDate(date);

      return;
    }
    onOutsidePress?.();
    Keyboard.dismiss();
  }

  // 선택되지 않은 행은 선택 모드 전환 때 다시 렌더되지 않을 수 있다.
  function handleLeadingPress(event?: GestureResponderEvent) {
    const busy = copying || selecting || isEditing || useNoteSelectionStore.getState().active;

    if (busy) {
      handleDayPress();

      return;
    }
    const y = (event?.nativeEvent.locationY ?? 0) - styles.screenViewStyle.paddingVertical;

    startInsertion(dropLayout?.leadingBoundary(date, y) ?? 0);
  }

  // 입력이 끝난 날짜의 편집 내용 저장.
  function handleBlur() {
    onFinish(date);
  }

  // 날짜 행의 세로 위치와 높이 전달.
  function handleLayout(event: LayoutChangeEvent) {
    const { y, height: rowHeight } = event.nativeEvent.layout;

    onMeasure(date, y, rowHeight);
  }

  return (
    <Pressable
      accessible={false}
      onPress={handleDayPress}
      onLayout={handleLayout}
      style={styles.screenPressableStyle(theme, isToday, dragging)}
    >
      <DayDate
        date={date}
        holidayName={holidayName}
        onInfo={() => setInfoOpen(true)}
        isToday={isToday}
        selecting={selecting}
        onOutsidePress={onOutsidePress}
        copying={copying}
        copyTarget={copyTarget}
        copySource={copySourceDate === date}
        onCopyDate={onCopyDate}
        onFinish={onFinish}
      />
      <Pressable
        accessible={!isEditing && !copying && !selecting}
        accessibilityRole="button"
        accessibilityLabel={date + ' 맨 앞에 일정 추가'}
        style={styles.insertFirst}
        onPress={handleLeadingPress}
      />
      <View pointerEvents={bodyPointerEvents(copying)} style={styles.screenViewStyle}>
        {isEditing ? (
          <ScheduleInput
            date={date}
            note={note}
            noteTimes={noteTimes}
            noteImportant={noteImportant}
            noteAlarms={noteAlarms}
            timeFormat={timeFormat}
            initialIndex={initialIndex}
            initialSlot={initialSlot}
            onBlur={handleBlur}
            onInputFocus={onInputFocus}
            onInputLayout={onInputLayout}
          />
        ) : (
          <DraggableSchedulePreview
            onMove={handleMove}
            dropLayout={dropLayout}
            rowPadding={styles.screenViewStyle.paddingVertical}
            onScrollLock={onChipScrollLock}
            onDragChange={setDragging}
            onOutsidePress={onOutsidePress}
            date={date}
            note={note}
            noteTimes={noteTimes}
            noteImportant={noteImportant}
            noteAlarms={noteAlarms}
            timeFormat={timeFormat}
            onEdit={startEditing}
            onInsert={startInsertion}
            selecting={selecting}
            selectedIndexes={selectedIndexes}
            onSelect={(index, begin) => onSelect(date, index, begin)}
          />
        )}
        {recurring.map((entry) => (
          <RecurringNote
            key={entry.id}
            entry={entry}
            date={date}
            onInputFocus={onInputFocus}
            onInputLayout={onInputLayout}
          />
        ))}
        {exceptions.map((exception) => (
          <View key={exception.recurringPlanId} style={styles.screenViewStyle2}>
            <Text style={styles.screenTextStyle(theme)}>
              {exception.cancelled ? '취소한 반복 일정' : '수정한 반복 일정'}
            </Text>
            <Button
              compact
              title="원래대로"
              onPress={() => {
                Keyboard.dismiss();
                saveException(exception.recurringPlanId, date, null);
              }}
            />
          </View>
        ))}
      </View>
      {infoOpen ? (
        <DateInfo date={date} name={holidayName ?? ''} onClose={() => setInfoOpen(false)} />
      ) : null}
    </Pressable>
  );
}, areDayRowsEqual);

// 복사 대상 선택 중 일정 터치 제한.
function bodyPointerEvents(copying: boolean) {
  return copying ? 'none' : 'auto';
}

function selectedChipIndexes(ids: readonly string[], selected: ReadonlySet<string>) {
  const indexes = new Set<number>();
  const empty = selected.size === 0;

  if (empty) {
    return indexes;
  }
  ids.forEach((id, index) => {
    const included = selected.has(id);

    if (included) {
      indexes.add(index);
    }
  });

  return indexes;
}
