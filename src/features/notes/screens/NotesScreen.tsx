import { layout, screen } from '../../../components/ui/layout.styles';
import { Stack } from 'expo-router';
import { useRef } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { useKeyboardVisible } from '../../../hooks/useKeyboardVisible';
import { useMemoShortcuts } from '../hooks/useMemoShortcuts';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Label, useTheme } from '../../../components/ui';
import { NotesHeader } from '../components/NotesHeader';
import { MemoEditor } from '../components/MemoEditor';
import { MemoList } from '../components/MemoList';
import { MemoEditorMenu } from '../components/MemoEditorMenu';
import { MemoListMenu } from '../components/MemoListMenu';
import { useMemoState } from '../hooks/useMemoState';
import { useMemoBack } from '../hooks/useMemoBack';
import { useMemoRoute } from '../hooks/useMemoRoute';
import type { MemoEditorHandle, MemoState } from '../types/presentation';
import * as styles from './NotesScreen.styles';

// 메모 화면에 상태와 레이아웃 적용.
export default function NotesScreen() {
  const state = useMemoState();
  const editorRef = useRef<MemoEditorHandle>(null);
  const editorOpen = state.editing !== undefined;

  useMemoShortcuts(state);

  useMemoBack(state);
  useMemoRoute(state);

  return (
    <NotesViewport>
      <View style={layout.page}>
        <NotesNavigation state={state} />
        <NotesHeader state={state} onTitleSubmit={() => editorRef.current?.focusBody()} />
        <MemoEditorMenu state={state} />
        <MemoListMenu state={state} />
        {state.trashOpen && !editorOpen ? (
          <Label muted style={styles.notice}>
            삭제한 메모는 30일 동안 복구할 수 있어요.
          </Label>
        ) : null}
        {state.error ? <Label style={styles.notice}>{state.error}</Label> : null}
        {editorOpen ? (
          <MemoEditor key={state.editing?.id ?? 'new'} state={state} ref={editorRef} />
        ) : (
          <MemoList state={state} />
        )}
      </View>
    </NotesViewport>
  );
}

// 메모 화면 전환과 헤더 구성.
function NotesNavigation({ state }: { state: MemoState }) {
  const editorOpen = state.editing !== undefined;

  return (
    <Stack.Screen
      options={{
        title: '메모',
        gestureEnabled: !editorOpen && !state.selecting,
        headerShown: false,
      }}
    />
  );
}

// 키보드에 맞춰 목록·편집 영역 배치.
function NotesViewport({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const keyboardVisible = useKeyboardVisible();

  return (
    <KeyboardAvoidingView style={screen(theme)} behavior="padding">
      <SafeAreaView
        style={screen(theme)}
        edges={keyboardVisible ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      >
        {children}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
