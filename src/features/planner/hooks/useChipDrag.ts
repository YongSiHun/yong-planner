import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from 'react';
import type { GestureResponderEvent, View } from 'react-native';
import { useNoteSelectionStore } from '../../../stores/noteSelection';
import { usePlanner } from '../../../stores/planner';
import type { MonthDropLayout } from '../services/dragGeometry';
import { dailyNoteItems } from '../services/note';
import { ChipDragSession, type ChipDragSnapshot } from './ChipDragSession';

interface ChipDragOptions {
  date: string;
  count: number;
  dropLayout?: MonthDropLayout;
  rowPadding?: number;
  surface: RefObject<ComponentRef<typeof View> | null>;
  onMove(from: number, boundary: number, destination: string): void;
  onScrollLock?(locked: boolean): void;
  onDragChange?(dragging: boolean): void;
}

// 날짜별 배치와 네이티브 터치를 드래그 세션에 연결.
export function useChipDrag({
  date,
  count,
  dropLayout,
  rowPadding = 0,
  surface,
  onMove,
  onScrollLock,
  onDragChange,
}: ChipDragOptions) {
  const [snapshot, setSnapshot] = useState<ChipDragSnapshot>(null);
  const armVersion = useRef(0);
  const [session] = useState(
    () => new ChipDragSession(setSnapshot, (index) => selectedItemId(date, index)),
  );
  const dragging = snapshot !== null;

  // 해제된 터치에 대해 늦게 도착한 측정 결과를 폐기.
  const releaseArm = useCallback(() => {
    armVersion.current++;
    session.releaseArm();
  }, [session]);

  // 마운트 해제나 시스템 취소 시 대기와 이동을 모두 해제.
  const cancel = useCallback(() => {
    armVersion.current++;
    session.cancel();
  }, [session]);

  // 이동이 시작되면 원본 행을 위에 표시.
  useLayoutEffect(() => {
    onDragChange?.(dragging);

    return () => onDragChange?.(false);
  }, [dragging, onDragChange]);

  // 현재 스크롤 잠금 경로를 등록.
  useLayoutEffect(() => {
    session.setOnScrollLock(onScrollLock);

    return cancel;
  }, [cancel, onScrollLock, session]);

  // 최신 이동 명령을 연결.
  useLayoutEffect(() => {
    session.setOnMove(onMove);
  }, [onMove, session]);

  // 칩이 줄어들면 남은 경계만 유지.
  useLayoutEffect(() => {
    session.setCount(count);
  }, [count, session]);

  // 월의 드롭 영역에 날짜별 배치를 등록.
  useLayoutEffect(() => {
    session.setTargetResolver((x, y) => dropLayout?.resolve(date, x, y, rowPadding) ?? null);

    return dropLayout?.register(date, session.boxes, count);
  }, [count, date, dropLayout, rowPadding, session]);

  // 칩 가장자리와 본문에서 같은 화면 좌표계를 사용.
  const arm = useCallback(
    (index: number, { nativeEvent }: GestureResponderEvent) => {
      const version = ++armVersion.current;

      surface.current?.measure((_, __, width, height, pageX, pageY) => {
        const current = version === armVersion.current && width > 0 && height > 0;

        if (current) {
          session.arm(index, nativeEvent, { x: pageX, y: pageY });
        }
      });
    },
    [session, surface],
  );

  return {
    index: snapshot?.index ?? null,
    box: snapshot?.box,
    offset: session.offset,
    markerOffset: session.markerOffset,
    markerHeight: session.markerHeight,
    handlers: session.pan.panHandlers,
    record: session.record,
    arm,
    releaseArm,
    cancel,
  };
}

// 현재 순서에서 선택 상태가 유효한 일정만 반환.
function selectedItemId(date: string, index: number) {
  const item = dailyNoteItems(usePlanner.getState().data, date)[index];
  const selected = item !== undefined && useNoteSelectionStore.getState().selected.has(item.id);

  return selected ? item.id : undefined;
}
