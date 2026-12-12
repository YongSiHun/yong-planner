import Storage from 'expo-sqlite/kv-store';
import { useEffect, useState } from 'react';
import { report } from '../../../components/ui';

const GUIDE_HIDDEN_KEY = 'planner.guide.v1.hidden';

// 플래너 사용법 열기 상태와 표시 설정 관리.
export function usePlannerGuide() {
  const [guideOpen, setGuideOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    let active = true;

    void Storage.getItem(GUIDE_HIDDEN_KEY)
      .then((hidden) => {
        if (!active) {
          return;
        }
        const isHidden = hidden === '1';

        setDontShowAgain(isHidden);
        setGuideOpen(!isHidden);
      })
      .catch(report);

    return () => {
      active = false;
    };
  }, []);

  // 가이드를 닫고 다시 보지 않기 설정 반영.
  function closeGuide() {
    setGuideOpen(false);
    void Storage.setItem(GUIDE_HIDDEN_KEY, dontShowAgain ? '1' : '0').catch(report);
  }

  return {
    guideOpen,
    dontShowAgain,
    setDontShowAgain,
    // 플래너 가이드 열기.
    openGuide: () => setGuideOpen(true),
    closeGuide,
  };
}
