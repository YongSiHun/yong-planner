import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { BackHandler, Keyboard } from 'react-native';
import { showToast } from '../components/ui';

const EXIT_CONFIRMATION_MS = 2000;

export function useExitBack(dismiss: () => boolean) {
  useFocusEffect(
    useCallback(() => {
      // 화면을 다시 방문하면 이전 종료 확인은 만료된 상태에서 시작한다.
      let lastBack: number | null = null;

      function resetConfirmation() {
        lastBack = null;
      }

      function requestExit() {
        const now = Date.now();
        const confirmed = lastBack !== null && now - lastBack < EXIT_CONFIRMATION_MS;

        if (confirmed) {
          BackHandler.exitApp();

          return;
        }
        lastBack = now;
        showToast('뒤로가기를 한 번 더 누르면 종료됩니다.');
      }

      function handleBack() {
        const keyboardOpen = Keyboard.isVisible();

        if (keyboardOpen) {
          Keyboard.dismiss();
          resetConfirmation();

          return true;
        }
        const handled = dismiss();

        if (handled) {
          resetConfirmation();

          return true;
        }
        requestExit();

        return true;
      }

      // Android는 키보드를 닫는 뒤로가기를 JS에 전달하지 않을 수 있다.
      const keyboard = Keyboard.addListener('keyboardDidShow', resetConfirmation);
      const subscription = BackHandler.addEventListener('hardwareBackPress', handleBack);

      return () => {
        subscription.remove();
        keyboard.remove();
      };
    }, [dismiss]),
  );
}
