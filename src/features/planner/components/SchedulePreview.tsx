import { Pressable, View, type GestureResponderEvent } from 'react-native';
import { useMemo, useRef } from 'react';
import { NOTE_SEPARATOR } from '../services/noteText';
import { useNoteSelectionStore } from '../../../stores/noteSelection';
import type { SchedulePreviewProps } from '../types/presentation';
import * as styles from './SchedulePreview.styles';
import { ScheduleChip } from './ScheduleChip';
import { dropTarget, type ChipBounds } from '../services/dragGeometry';

// 날짜의 일정 칩과 빈 영역 터치 동작 구성.
export function SchedulePreview({
  note,
  noteTimes = [],
  noteImportant = [],
  noteAlarms = [],
  timeFormat = '24h',
  date,
  onEdit,
  onArm,
  onOutsidePress,
  onChipLayout,
  draggingIndex,
  overlay,
  onInsert,
  selecting = false,
  selectedIndexes = new Set<number>(),
  onSelect = () => {},
}: SchedulePreviewProps) {
  const parts = useMemo(
    () =>
      note
        .split(NOTE_SEPARATOR)
        .map((part, index) => ({ part, index }))
        .filter(({ part }) => part.trim().length > 0),
    [note],
  );
  const hasContent = parts.length > 0;
  const blankIndex = hasContent ? undefined : 0;
  const boxes = useRef(new Map<number, ChipBounds>());

  // 빈 영역의 좌표를 입력 경계로 해석.
  function handleBlankPress(event?: GestureResponderEvent) {
    const active = selecting || useNoteSelectionStore.getState().active;

    if (active) {
      onOutsidePress?.();

      return;
    }
    const visibleBoxes = new Map<number, ChipBounds>();

    parts.forEach(({ index }) => {
      const box = boxes.current.get(index);

      if (box) {
        visibleBoxes.set(index, box);
      }
    });
    const target = insertionTarget(visibleBoxes, event);
    const canInsert = target !== null && onInsert !== undefined;

    if (canInsert) {
      onInsert(target.boundary);

      return;
    }
    onEdit(blankIndex);
  }

  // 선택 모드에 맞춰 칩을 선택하거나 편집.
  function handleChipPress(index: number) {
    const active = selecting || useNoteSelectionStore.getState().active;

    if (active) {
      onSelect(index);

      return;
    }
    onEdit(index);
  }

  // 선택하거나 지정한 칩 경계에 입력 시작.
  function handleInsertion(index: number, boundary: number) {
    const active = selecting || useNoteSelectionStore.getState().active;

    if (active) {
      onSelect(index);

      return;
    }
    onInsert?.(boundary);
  }

  if (!hasContent) {
    return (
      <Pressable
        onPress={handleBlankPress}
        accessibilityRole="button"
        accessibilityLabel={date + ', 일정 입력'}
        style={styles.emptyPreview}
      ></Pressable>
    );
  }

  return (
    <Pressable accessible={false} onPress={handleBlankPress} style={styles.preview}>
      {parts.map(({ part, index }) => (
        <View
          key={index}
          onLayout={(event) => {
            boxes.current.set(index, event.nativeEvent.layout);
            onChipLayout?.(index, event);
          }}
          style={styles.chipWrapper(draggingIndex, index)}
        >
          <ScheduleChip
            content={part}
            important={noteImportant[index]}
            alarm={noteAlarms[index]}
            time={noteTimes[index]}
            timeFormat={timeFormat}
            selected={selectedIndexes.has(index)}
            selecting={selecting}
            onLongPress={(event) => {
              onSelect(index, true);
              onArm?.(index, event);
            }}
            onPress={() => handleChipPress(index)}
            onBefore={() => handleInsertion(index, index)}
            onAfter={() => handleInsertion(index, index + 1)}
          />
        </View>
      ))}
      {overlay}
    </Pressable>
  );
}

// 터치 좌표의 인접 삽입 경계 조회.
function insertionTarget(boxes: ReadonlyMap<number, ChipBounds>, event?: GestureResponderEvent) {
  const hasEvent = event !== undefined;

  if (!hasEvent) {
    return null;
  }

  return dropTarget(boxes, event.nativeEvent.locationX, event.nativeEvent.locationY);
}
