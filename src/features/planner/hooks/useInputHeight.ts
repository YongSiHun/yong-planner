import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { TextInputContentSizeChangeEvent } from 'react-native';

// 줄바꿈과 글꼴 배율에 맞춰 입력창 높이를 조절.
export function useInputHeight(minHeight: number, maxHeight: number) {
  const [height, setHeight] = useState(minHeight);
  const measuredHeight = useRef(0);

  // 높이 범위를 벗어난 글자는 입력창 내부에서 스크롤.
  const clampHeight = useCallback(
    (measured: number) => Math.max(minHeight, Math.min(measured, maxHeight)),
    [minHeight, maxHeight],
  );

  // 겉보기 높이가 달라질 때만 화면을 갱신.
  const handleContentSize = useCallback(
    (event: TextInputContentSizeChangeEvent) => {
      const next = Math.ceil(event.nativeEvent.contentSize.height);
      const valid = Number.isFinite(next) && next > 0;

      if (!valid) {
        return;
      }
      const previous = clampHeight(measuredHeight.current);
      const height = clampHeight(next);
      const changed = previous !== height;

      measuredHeight.current = next;

      if (changed) {
        setHeight(height);
      }
    },
    [clampHeight],
  );

  // 글꼴 배율 변경 시 마지막 네이티브 측정값을 적용.
  useLayoutEffect(() => {
    setHeight(clampHeight(measuredHeight.current));
  }, [clampHeight]);

  return { height, handleContentSize };
}
