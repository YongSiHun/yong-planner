import { useCallback, useEffect, useRef } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import { ChipBoundarySearch, type ChipBounds } from '../services/dragGeometry';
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
      if (!event) {
        activate(entries.length, true);

        return;
      }
      const search = new ChipBoundarySearch(
        event.nativeEvent.locationX,
        event.nativeEvent.locationY,
      );

      entries.some((entry, index) => {
        const box = boxes.current.get(entry.key);

        return box !== undefined && search.visit(index, box);
      });
      activate(search.result()?.boundary ?? entries.length, true);
    },
    [entries, activate],
  );

  return { record, handleBlankPress };
}
