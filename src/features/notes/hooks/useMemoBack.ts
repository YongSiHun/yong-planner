import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { BackHandler, Keyboard } from 'react-native';
import type { MemoState } from '../types/presentation';

// 메모 화면에 상태별 뒤로 가기 연결.
export function useMemoBack({
  editing,
  selecting,
  trashOpen,
  closeEditor,
  cancelSelection,
  closeTrash,
}: MemoState) {
  const editorOpen = editing !== undefined;
  const active = editorOpen || selecting || trashOpen;

  useFocusEffect(
    useCallback(() => {
      if (!active) {
        return;
      }
      // 현재 상태에서 처리 가능한 뒤로 가기 실행.
      const back = () => {
        const keyboardOpen = Keyboard.isVisible();

        if (keyboardOpen) {
          Keyboard.dismiss();

          return true;
        }
        handleNotesBack(editorOpen, selecting, closeEditor, cancelSelection, closeTrash);

        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', back);

      return () => subscription.remove();
    }, [active, editorOpen, selecting, closeEditor, cancelSelection, closeTrash]),
  );
}

// 편집·메뉴·선택 상태에 맞춰 뒤로 가기 처리.
function handleNotesBack(
  editorOpen: boolean,
  selecting: boolean,
  closeEditor: () => void,
  cancelSelection: () => void,
  closeTrash: () => void,
) {
  if (editorOpen) {
    closeEditor();

    return;
  }
  if (selecting) {
    cancelSelection();

    return;
  }
  closeTrash();
}
