import {
  Animated,
  PanResponder,
  type LayoutChangeEvent,
  type NativeTouchEvent,
} from 'react-native';
import type { ChipBounds, DatedDropTarget } from '../services/dragGeometry';

const DRAG_START_DISTANCE = 8;

export type ChipDragSnapshot = { index: number; box: ChipBounds } | null;
type TouchPosition = Pick<NativeTouchEvent, 'identifier' | 'pageX' | 'pageY'>;
type Point = { x: number; y: number };
type DragAnchor = NonNullable<ChipDragSnapshot> & {
  id: string;
  touch: TouchPosition;
  origin: Point;
};

export class ChipDragSession {
  readonly offset = new Animated.ValueXY();
  readonly markerOffset = new Animated.ValueXY();
  readonly markerHeight = new Animated.Value(0);
  readonly boxes = new Map<number, ChipBounds>();
  private resolveTarget?: (x: number, y: number) => DatedDropTarget | null;
  private target: DatedDropTarget | null = null;
  private onMove?: (from: number, boundary: number, destination: string) => void;
  private armed: DragAnchor | null = null;
  private moving: DragAnchor | null = null;
  private onScrollLock?: (locked: boolean) => void;
  private scrollLocked = false;
  readonly pan = PanResponder.create({
    // 길게 누르는 동안의 작은 흔들림은 선택으로 유지.
    onMoveShouldSetPanResponderCapture: ({ nativeEvent }) => {
      const start = this.armed?.touch;

      return (
        start !== undefined &&
        start.identifier === nativeEvent.identifier &&
        nativeEvent.touches.length === 1 &&
        Math.hypot(nativeEvent.pageX - start.pageX, nativeEvent.pageY - start.pageY) >=
          DRAG_START_DISTANCE
      );
    },
    // 캡처 시 실제 이동 좌표를 적용.
    onPanResponderGrant: ({ nativeEvent }) => this.begin(nativeEvent),
    // 잡은 지점을 유지하며 이동.
    onPanResponderMove: ({ nativeEvent }) => this.move(nativeEvent),
    // 손가락을 뗀 위치에 놓기.
    onPanResponderRelease: ({ nativeEvent }) => this.finish(nativeEvent),
    // 두 손가락 이상이면 드래그 중단.
    onPanResponderStart: ({ nativeEvent }) => {
      const multipleTouches = nativeEvent.touches.length > 1;

      if (multipleTouches) {
        this.cancel();
      }
    },
    // 시스템 취소 시 스크롤 복구.
    onPanResponderTerminate: () => this.cancel(),
    // 응답권을 얻지 못하면 대기 상태 해제.
    onPanResponderReject: () => this.cancel(),
    // 드래그가 끝날 때까지 응답권 유지.
    onPanResponderTerminationRequest: () => false,
  });

  // 드래그 표시와 선택된 일정 조회를 연결.
  constructor(
    private publish: (snapshot: ChipDragSnapshot) => void,
    private selectedId: (index: number) => string | undefined,
  ) {}

  // 일정 영역 좌표를 삽입 경계에 연결.
  setTargetResolver(resolve: (x: number, y: number) => DatedDropTarget | null) {
    this.resolveTarget = resolve;
  }

  // 공백은 렌더되지 않으므로 측정 대상에서 빼고 원래 인덱스는 유지.
  setChips(chips: readonly string[]) {
    this.boxes.forEach((_, index) => {
      const stale = !chips[index]?.trim();

      if (stale) {
        this.boxes.delete(index);
      }
    });

    return chips.reduce((count, chip) => count + Number(chip.trim().length > 0), 0);
  }

  // 놓기 명령 갱신.
  setOnMove(onMove: (from: number, boundary: number, destination: string) => void) {
    this.onMove = onMove;
  }

  // 월 화면의 스크롤 잠금 연결.
  setOnScrollLock(onScrollLock?: (locked: boolean) => void) {
    this.onScrollLock = onScrollLock;
  }

  // 잠금 상태가 바뀔 때만 스크롤을 갱신.
  private lockScroll(locked: boolean) {
    const unchanged = this.scrollLocked === locked;

    if (unchanged) {
      return;
    }
    this.scrollLocked = locked;
    this.onScrollLock?.(locked);
  }

  // 칩의 배치 좌표 저장.
  record = (index: number, event: LayoutChangeEvent) => {
    this.boxes.set(index, event.nativeEvent.layout);
  };

  // 누른 지점과 칩 경계를 저장하고 스크롤을 잠금.
  arm = (index: number, { identifier, pageX, pageY }: TouchPosition, origin: Point) => {
    const box = this.boxes.get(index);
    const id = this.selectedId(index);
    const available = box !== undefined && id !== undefined;

    this.armed = available ? { index, box, id, touch: { identifier, pageX, pageY }, origin } : null;
    this.lockScroll(available);
  };

  // 이동 없이 뗀 경우 스크롤 잠금 해제.
  releaseArm = () => {
    this.armed = null;
    const idle = this.moving === null;

    if (idle) {
      this.lockScroll(false);
    }
  };

  // 응답권을 넘겨받은 첫 이동부터 오버레이를 배치.
  private begin(touch: TouchPosition) {
    const drag = this.armed;
    const canBegin = drag !== null && this.selectedId(drag.index) === drag.id;

    if (!canBegin) {
      this.cancel();

      return;
    }
    this.armed = null;
    this.moving = drag;
    this.move(touch);
    this.publish({ index: drag.index, box: drag.box });
  }

  // 손가락을 뗀 좌표에서 경계를 다시 계산해 한 번만 저장.
  private finish(touch: TouchPosition) {
    const drag = this.moving;
    const canDrop = drag !== null && this.selectedId(drag.index) === drag.id;

    if (!canDrop) {
      this.cancel();

      return;
    }
    const target = this.targetAt(drag, touch);

    this.cancel();

    if (target) {
      this.onMove?.(drag.index, target.boundary, target.date);
    }
  }

  // 누른 지점을 기준으로 칩 이동량과 삽입선만 갱신.
  private move(touch: TouchPosition) {
    const drag = this.moving;
    const matches = drag !== null && drag.touch.identifier === touch.identifier;

    if (!matches) {
      return;
    }
    this.offset.setValue({ x: touch.pageX - drag.touch.pageX, y: touch.pageY - drag.touch.pageY });
    this.updateMarker(this.targetAt(drag, touch));
  }

  // 화면 좌표를 일정 영역 좌표로 변환해 삽입 경계를 조회.
  private targetAt(drag: DragAnchor, touch: TouchPosition) {
    const matches = drag.touch.identifier === touch.identifier;

    if (!matches) {
      return null;
    }

    return this.resolveTarget?.(touch.pageX - drag.origin.x, touch.pageY - drag.origin.y) ?? null;
  }

  // 경계가 바뀔 때만 삽입선과 높이를 갱신.
  private updateMarker(next: DatedDropTarget | null) {
    const unchanged = sameTarget(this.target, next);

    if (unchanged) {
      return;
    }
    this.target = next;

    if (!next) {
      this.markerHeight.setValue(0);

      return;
    }
    this.markerOffset.setValue({ x: next.x, y: next.y });
    this.markerHeight.setValue(next.height);
  }

  // 드래그 상태와 스크롤 잠금을 정리.
  cancel = () => {
    const wasMoving = this.moving !== null;

    this.armed = null;
    this.moving = null;
    this.target = null;
    this.lockScroll(false);

    if (wasMoving) {
      this.markerHeight.setValue(0);
      this.offset.setValue({ x: 0, y: 0 });
      this.publish(null);
    }
  };
}

// 날짜와 경계가 같은 삽입선은 재사용.
function sameTarget(before: DatedDropTarget | null, after: DatedDropTarget | null): boolean {
  return (
    before?.date === after?.date &&
    before?.boundary === after?.boundary &&
    before?.x === after?.x &&
    before?.y === after?.y &&
    before?.height === after?.height
  );
}
