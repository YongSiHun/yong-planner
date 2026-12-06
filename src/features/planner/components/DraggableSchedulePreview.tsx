import type { MonthDropLayout } from '../services/dragGeometry';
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
};

export function DraggableSchedulePreview({
  onMove,
  onScrollLock,
  dropLayout,
  rowPadding,
  ...props
}: DraggablePreviewProps) {
  const theme = useTheme();
  const drag = useChipDrag(
    onMove,
    props.note.trim() ? props.note.split(',').length : 0,
    props.date,
    onScrollLock,
    dropLayout,
    rowPadding,
  );
  const index = drag.index;
  const box = drag.box;
  const hasOverlay = index !== null && box !== undefined;

  return (
    <View {...drag.handlers} onTouchEnd={drag.releaseArm} onTouchCancel={drag.cancel}>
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
                style={styles.overlay(box, drag.offset.getTranslateTransform())}
              >
                <ScheduleChip
                  content={props.note.split(',')[index]!}
                  important={props.noteImportant?.[index]}
                  alarm={props.noteAlarms?.[index]}
                  time={props.noteTimes?.[index]}
                  timeFormat={props.timeFormat}
                  selected={props.selectedIndexes?.has(index)}
                  onPress={noop}
                  onLongPress={noop}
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

function noop() {}
