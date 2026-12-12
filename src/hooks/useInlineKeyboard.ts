import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import {
  Dimensions,
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  type TextInput,
} from 'react-native';

// 키보드와 화면 높이에 맞춰 활성 입력창 가시성 유지.
export function useInlineKeyboard(
  scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>,
  scrollKey?: string,
) {
  const offset = useRef(0);
  const focusedInput = useRef<ComponentRef<typeof TextInput> | null>(null);
  const frame = useRef<number | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    offset.current = 0;
  }, [scrollKey]);
  // 측정한 입력창을 가리지 않도록 스크롤.
  const revealInput = useCallback(() => {
    const input = focusedInput.current;
    const scroll = scrollRef.current;
    const canMeasure = input !== null && scroll !== null;

    if (!canMeasure) {
      return;
    }
    // Discard native measurements taken before a more recent scroll.
    const measuredOffset = offset.current;

    scroll.measureInWindow((_, scrollTop, __, scrollHeight) => {
      input.measureInWindow((_, top, __, height) => {
        const visibleBottom = Math.min(
          scrollTop + scrollHeight,
          Keyboard.metrics()?.screenY ?? Infinity,
          Dimensions.get('window').height,
        );
        const overlap = top + height + 16 - visibleBottom;
        const isCovered =
          overlap > 0 && focusedInput.current === input && offset.current === measuredOffset;

        if (isCovered) {
          scroll.scrollTo({ y: measuredOffset + overlap, animated: false });
        }
      });
    });
  }, [scrollRef]);
  // 레이아웃이 반영된 프레임에 입력창 노출 예약.
  const scheduleReveal = useCallback(() => {
    const hasFrame = frame.current !== null;

    if (hasFrame) {
      return;
    }
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      revealInput();
    });
  }, [revealInput]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
      scheduleReveal();
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    const resize = Keyboard.addListener('keyboardDidChangeFrame', scheduleReveal);

    return () => {
      show.remove();
      hide.remove();
      resize.remove();
      focusedInput.current = null;
      const hasFrame = frame.current !== null;

      if (hasFrame) {
        cancelAnimationFrame(frame.current!);
      }
    };
  }, [scheduleReveal]);

  // 현재 포커스 입력창과 측정 상태를 갱신.
  const handleInputFocus = useCallback(
    (input: ComponentRef<typeof TextInput> | null) => {
      focusedInput.current = input;
      scheduleReveal();
    },
    [scheduleReveal],
  );

  // 스크롤 위치를 다음 입력창 노출 측정에 기록.
  const handleKeyboardScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  }, []);

  return { keyboardVisible, handleInputFocus, scheduleReveal, handleKeyboardScroll };
}
