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

  function onTouchStart(event: GestureResponderEvent) {
    const pending = cancelPendingFocus();

    if (pending) {
      setAllowKeyboard(false);
    }
    start.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY };
    dragged.current = false;
  }

  function onTouchMove(event: GestureResponderEvent) {
    const alreadyDragged = dragged.current;

    if (alreadyDragged) {
      return;
    }
    const dx = event.nativeEvent.pageX - start.current.x;
    const dy = event.nativeEvent.pageY - start.current.y;

    dragged.current = dx * dx + dy * dy > TAP_SLOP_SQUARED;
  }

  function onTouchEnd(event: GestureResponderEvent) {
    onTouchMove(event);
    const ignore = dragged.current || allowKeyboard;

    if (ignore) {
      return;
    }
    cancelPendingFocus();
    setAllowKeyboard(true);
    input.current?.blur();
    // showSoftInputOnFocus가 네이티브에 반영된 다음 프레임에서 다시 포커스한다.
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      input.current?.focus();
    });
  }

  function onTouchCancel() {
    dragged.current = true;
    const cancelled = cancelPendingFocus();

    if (cancelled) {
      setAllowKeyboard(false);
    }
  }

  return { allowKeyboard, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel };
}
