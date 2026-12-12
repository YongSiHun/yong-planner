import { useCallback, useEffect, useRef } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import { dropTarget, type ChipBounds } from '../services/dragGeometry';
import type { EditorEntry } from '../services/ScheduleEditSession';

// 편집 칩의 경계와 빈 공간 터치를 연결.
export function useScheduleChipLayout(
  entries: readonly EditorEntry[],
  activate: (index: number, insert: boolean) => void,
) {
  const boxes = useRef(new Map<number, ChipBounds>());

  useEffect(() => {
    const retained = new Set(entries.map((entry) => entry.key));

    boxes.current.forEach((_, key) => {
      const removed = !retained.has(key);

      if (removed) {
        boxes.current.delete(key);
      }
    });
  }, [entries]);
  // 편집 항목의 최신 위치와 크기 기록.
  const record = useCallback((key: number, event: LayoutChangeEvent) => {
    boxes.current.set(key, event.nativeEvent.layout);
  }, []);
  // 빈 영역이 가리키는 칩 경계에 입력 삽입.
  const handleBlankPress = useCallback(
    (event?: GestureResponderEvent) => {
      const bounds = new Map<number, ChipBounds>();

      entries.forEach((entry, index) => {
        const box = boxes.current.get(entry.key);

        if (box) {
          bounds.set(index, box);
        }
      });
      const target =
        event && dropTarget(bounds, event.nativeEvent.locationX, event.nativeEvent.locationY);

      activate(target?.boundary ?? entries.length, true);
    },
    [entries, activate],
  );

  return { record, handleBlankPress };
}
