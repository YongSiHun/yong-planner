import { useMemo, useRef, type ComponentRef } from 'react';
import type { MonthDropLayout } from '../services/dragGeometry';
import { NOTE_SEPARATOR } from '../services/noteText';
import { Animated, View } from 'react-native';
import { useTheme } from '../../../components/ui';
import { useChipDrag } from '../hooks/useChipDrag';
import type { SchedulePreviewProps } from '../types/presentation';
import * as styles from './DraggableSchedulePreview.styles';
import { ScheduleChip } from './ScheduleChip';
import { SchedulePreview } from './SchedulePreview';

type DraggablePreviewProps = SchedulePreviewProps & {
  onMove(from: number, boundary: number, destination: string): void;
  dropLayout: MonthDropLayout;
  rowPadding: number;
  onScrollLock?(locked: boolean): void;
  onDragChange(dragging: boolean): void;
};

// 일정 미리보기에 드래그 칩과 삽입선을 표시.
export function DraggableSchedulePreview({
  onMove,
  onScrollLock,
  onDragChange,
  dropLayout,
  rowPadding,
  ...props
}: DraggablePreviewProps) {
  const theme = useTheme();
  const surface = useRef<ComponentRef<typeof View>>(null);
  const chips = useMemo(() => (props.note ? props.note.split(NOTE_SEPARATOR) : []), [props.note]);
  const drag = useChipDrag({
    date: props.date,
    count: chips.length,
    surface,
    onMove,
    onScrollLock,
    onDragChange,
    dropLayout,
    rowPadding,
  });
  const index = drag.index;
  const box = drag.box;
  const hasOverlay = index !== null && box !== undefined;

  return (
    <View
      ref={surface}
      collapsable={false}
      {...drag.handlers}
      onTouchEnd={drag.releaseArm}
      onTouchCancel={drag.cancel}
    >
      <SchedulePreview
        {...props}
        onArm={drag.arm}
        onChipLayout={drag.record}
        draggingIndex={index}
        overlay={
          hasOverlay ? (
            <>
              <Animated.View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={styles.overlay(box, drag.offset.getTranslateTransform())}
              >
                <ScheduleChip
                  content={chips[index] ?? ''}
                  important={props.noteImportant?.[index]}
                  alarm={props.noteAlarms?.[index]}
                  time={props.noteTimes?.[index]}
                  timeFormat={props.timeFormat}
                  selected={props.selectedIndexes?.has(index)}
                />
              </Animated.View>
              <Animated.View
                pointerEvents="none"
                style={styles.marker(
                  theme,
                  drag.markerHeight,
                  drag.markerOffset.getTranslateTransform(),
                )}
              />
            </>
          ) : null
        }
      />
    </View>
  );
}
