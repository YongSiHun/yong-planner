import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, type GestureResponderEvent, type TextInput } from 'react-native';

const TAP_SLOP = 8;
const TAP_SLOP_SQUARED = TAP_SLOP * TAP_SLOP;

// 드래그 중에는 네이티브 스크롤을 유지하고, 완료된 탭에서만 키보드를 연다.
export function useMemoInputFocus(input: RefObject<ComponentRef<typeof TextInput> | null>) {
  const start = useRef({ x: 0, y: 0 });
  const dragged = useRef(false);
  const [allowKeyboard, setAllowKeyboard] = useState(false);
  const frame = useRef<number | null>(null);
  // 예정된 본문 포커스 요청을 취소.
  const cancelPendingFocus = useCallback(() => {
    const pending = frame.current !== null;

    if (pending) {
      cancelAnimationFrame(frame.current!);
      frame.current = null;
    }

    return pending;
  }, []);

  useEffect(() => {
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      cancelPendingFocus();
      setAllowKeyboard(false);
    });

    return () => {
      hide.remove();
      cancelPendingFocus();
    };
  }, [cancelPendingFocus]);

  // 터치 시작점과 포커스 상태 기록.
  function onTouchStart(event: GestureResponderEvent) {
    const pending = cancelPendingFocus();

    if (pending) {
      setAllowKeyboard(false);
    }
    start.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
    dragged.current = false;
  }

  // 이동 거리를 기준으로 탭과 스크롤 구분.
  function onTouchMove(event: GestureResponderEvent) {
    const alreadyDragged = dragged.current;

    if (alreadyDragged) {
      return;
    }
    const dx = event.nativeEvent.pageX - start.current.x;
    const dy = event.nativeEvent.pageY - start.current.y;

    dragged.current = dx * dx + dy * dy > TAP_SLOP_SQUARED;
  }

  // 본문을 포커스하기 전에 키보드 입력을 허용.
  const focusBody = useCallback(() => {
    cancelPendingFocus();
    setAllowKeyboard(true);
    input.current?.blur();
    // Wait one frame for showSoftInputOnFocus before moving focus from the title.
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      input.current?.focus();
    });
  }, [cancelPendingFocus, input]);

  // 이동 없이 놓았을 때 본문에 포커스.
  function onTouchEnd(event: GestureResponderEvent) {
    onTouchMove(event);
    const canFocus = !dragged.current && !allowKeyboard;

    if (canFocus) {
      focusBody();
    }
  }

  // 취소된 제스처의 입력 요청 정리.
  function onTouchCancel() {
    dragged.current = true;
    const cancelled = cancelPendingFocus();

    if (cancelled) {
      setAllowKeyboard(false);
    }
  }

  return { allowKeyboard, focusBody, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}
