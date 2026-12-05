import { showToast } from '../../../components/ui';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import type { LayoutChangeEvent, ScrollView } from 'react-native';
import { safeShiftMonth, today } from '../../../utils/date';
import { centeredDateOffset } from '../services/navigation';

interface RowPosition {
  y: number;
  height: number;
}

export function useMonthNavigation() {
  const [month, setMonth] = useState(today);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef(new Map<string, RowPosition>());
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const navigationFrame = useRef<number | null>(null);
  const pendingDate = useRef<string | null>(today());

  const scrollToDate = useCallback((date: string, animated = true) => {
    const position = positions.current.get(date);
    const hasLayout =
      position !== undefined &&
      viewportHeight.current > 0 &&
      contentHeight.current > 0 &&
      scrollRef.current !== null;

    if (!hasLayout) {
      return;
    }

    scrollRef.current?.scrollTo({
      y: centeredDateOffset(
        position.y,
        position.height,
        viewportHeight.current,
        contentHeight.current,
      ),
      animated,
    });
    pendingDate.current = null;
  }, []);

  const finishPendingNavigation = useCallback(() => {
    const hasPendingDate = pendingDate.current !== null;

    if (!hasPendingDate) {
      return;
    }
    const hasFrame = navigationFrame.current !== null;

    if (hasFrame) {
      cancelAnimationFrame(navigationFrame.current!);
    }
    // Initial native layout must finish before scrolling, just like a later Today tap.
    navigationFrame.current = requestAnimationFrame(() => {
      navigationFrame.current = null;
      const date = pendingDate.current;
      const hasDate = date !== null;

      if (hasDate) {
        scrollToDate(date, false);
      }
    });
  }, [scrollToDate]);

  useEffect(
    () => () => {
      const hasFrame = navigationFrame.current !== null;

      if (hasFrame) {
        cancelAnimationFrame(navigationFrame.current!);
      }
    },
    [],
  );

  function showDate(date: string) {
    pendingDate.current = date;
    const isSameMonth = month.slice(0, 7) === date.slice(0, 7);

    if (isSameMonth) {
      scrollToDate(date);

      return;
    }

    positions.current.clear();
    contentHeight.current = 0;
    setMonth(date);
  }

  function handleMonthChange(amount: number) {
    const next = safeShiftMonth(month.slice(0, 7) + '-01', amount);

    if (!next) {
      showToast('연도는 1~9999 범위에서 이동할 수 있어요.');

      return;
    }
    positions.current.clear();
    contentHeight.current = 0;
    pendingDate.current = null;
    setMonth(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  const handleContentSizeChange = useCallback(
    (_: number, height: number) => {
      contentHeight.current = height;
      finishPendingNavigation();
    },
    [finishPendingNavigation],
  );

  const resolveDropDate = useCallback((source: string, offsetY: number) => {
    const origin = positions.current.get(source);

    if (!origin) {
      return undefined;
    }
    const y = origin.y + offsetY;

    return [...positions.current].find(([, row]) => y >= row.y && y < row.y + row.height)?.[0];
  }, []);

  const handleMeasure = useCallback(
    (date: string, y: number, height: number) => {
      positions.current.set(date, { y, height });
      const isPendingDate = pendingDate.current === date;

      if (isPendingDate) {
        finishPendingNavigation();
      }
    },
    [finishPendingNavigation],
  );

  const handleViewportLayout = useCallback(
    (event: LayoutChangeEvent) => {
      viewportHeight.current = event.nativeEvent.layout.height;
      finishPendingNavigation();
    },
    [finishPendingNavigation],
  );

  return {
    month,
    scrollRef,
    showDate,
    handleMonthChange,
    handleContentSizeChange,
    resolveDropDate,
    handleMeasure,
    handleViewportLayout,
  };
}
