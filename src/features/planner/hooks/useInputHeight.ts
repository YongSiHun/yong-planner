import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { TextInputContentSizeChangeEvent } from 'react-native';

// Native measures wrapping and font scaling; React only updates when the height changes.
export function useInputHeight(maxHeight: number) {
  const [height, setHeight] = useState<number>();
  const currentHeight = useRef<number | undefined>(undefined);
  const handleContentSize = useCallback(
    (event: TextInputContentSizeChangeEvent) => {
      const next = Math.ceil(event.nativeEvent.contentSize.height);
      const previous = currentHeight.current;
      const valid = Number.isFinite(next) && next > 0;

      if (!valid) {
        return;
      }
      currentHeight.current = next;
      const height = Math.min(next, maxHeight);
      const changed = previous === undefined || Math.min(previous, maxHeight) !== height;

      if (changed) {
        setHeight(height);
      }
    },
    [maxHeight],
  );

  useLayoutEffect(() => {
    const measured = currentHeight.current;
    const available = measured !== undefined;

    if (available) {
      setHeight(Math.min(measured, maxHeight));
    }
  }, [maxHeight]);

  return { height, handleContentSize };
}
