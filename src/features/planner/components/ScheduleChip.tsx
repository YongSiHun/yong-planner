import Feather from '@expo/vector-icons/Feather';
import { useMemo } from 'react';
import { useNoteSelectionStore } from '../../../stores/noteSelection';
import { Pressable, Text, type GestureResponderEvent } from 'react-native';
import { useTheme } from '../../../components/ui';
import { formatScheduleContent, parseScheduleTimePrefix } from '../services/time';
import type { TimeFormat } from '../types';
import * as styles from './ScheduleChip.styles';

// 일정·시간·알람과 터치 동작을 칩에 표시.
export function ScheduleChip({
  content,
  important = false,
  alarm = false,
  time,
  timeFormat = '24h',
  onPress,
  onLongPress,
  onBefore,
  onAfter,
  selected = false,
  selecting = false,
}: {
  content: string;
  important?: boolean;
  alarm?: boolean;
  time?: string | null;
  timeFormat?: TimeFormat;
  onPress?(): void;
  onLongPress?(event: GestureResponderEvent): void;
  onBefore?(): void;
  onAfter?(): void;
  selected?: boolean;
  selecting?: boolean;
}) {
  const theme = useTheme();
  const trimmed = content.trim();
  const hasContent = trimmed.length > 0;
  const selectionActive = useNoteSelectionStore((state) => state.active);
  const isSelecting = selecting || selectionActive;
  const label = useMemo(() => {
    const parsed = parseScheduleTimePrefix(trimmed);

    return formatScheduleContent(parsed.content, parsed.time ?? time, timeFormat);
  }, [trimmed, time, timeFormat]);

  const chipStyle = useMemo(
    () => styles.chip(selected, theme, important),
    [selected, theme, important],
  );
  const labelNode = useMemo(
    () => <Text style={styles.chipLabel(selected, theme, important)}>{label}</Text>,
    [selected, theme, important, label],
  );

  if (!hasContent) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole={isSelecting ? 'checkbox' : 'button'}
      accessibilityLabel={chipAccessibilityLabel(label, important) + (alarm ? ', 알람 설정됨' : '')}
      accessibilityState={{ selected, checked: selected }}
      accessibilityHint="길게 누르면 여러 일정을 선택할 수 있어요."
      onPress={(event) => {
        event?.stopPropagation();
        onPress?.();
      }}
      onLongPress={onLongPress}
      style={chipStyle}
    >
      <ChipStatus important={important} alarm={alarm} selected={selected} />
      {labelNode}
      <ChipEdges
        selecting={isSelecting}
        content={trimmed}
        onBefore={onBefore}
        onAfter={onAfter}
        onLongPress={onLongPress}
        onPress={onPress}
      />
    </Pressable>
  );
}

// 앞 또는 뒤에 삽입하는 터치 영역 표시.
function ChipEdge({
  side,
  label,
  onPress,
  onLongPress,
}: {
  side: 'left' | 'right';
  label: string;
  onPress?: () => void;
  onLongPress?(event: GestureResponderEvent): void;
}) {
  const canPress = onPress !== undefined;

  if (!canPress) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={(event) => {
        event?.stopPropagation();
        onPress?.();
      }}
      onLongPress={onLongPress}
      hitSlop={2}
      style={styles.chipEdge(side)}
    />
  );
}

// 선택 모드에 맞춰 양쪽 가장자리 동작 연결.
function ChipEdges({
  selecting,
  content,
  onBefore,
  onAfter,
  onLongPress,
  onPress,
}: {
  selecting: boolean;
  content: string;
  onBefore?: () => void;
  onAfter?: () => void;
  onLongPress?(event: GestureResponderEvent): void;
  onPress?(): void;
}) {
  // 선택 전환 중 native 터치 대상 유지.
  return (
    <>
      <ChipEdge
        side="left"
        label={content + (selecting ? ' 선택' : ' 앞에 입력')}
        onPress={selecting ? onPress : onBefore}
        onLongPress={onLongPress}
      />
      <ChipEdge
        side="right"
        label={content + (selecting ? ' 선택' : ' 뒤에 입력')}
        onPress={selecting ? onPress : onAfter}
        onLongPress={onLongPress}
      />
    </>
  );
}

// 일정 중요 상태를 접근성 이름에 포함.
function chipAccessibilityLabel(label: string, important: boolean): string {
  return label + (important ? ', 중요 일정' : ', 일정');
}

// 중요 일정과 알람 표시 아이콘을 배열.
function ChipStatus({
  important,
  alarm,
  selected,
}: {
  important: boolean;
  alarm: boolean;
  selected: boolean;
}) {
  const theme = useTheme();
  const color = selected ? theme.onAccent : theme.accent;

  return (
    <>
      {important && <Feather name="star" size={13} color={color} />}
      {alarm && <Feather name="bell" size={13} color={color} />}
    </>
  );
}
