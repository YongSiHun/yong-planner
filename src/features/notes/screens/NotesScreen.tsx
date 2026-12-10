import { layout, screen } from '../../../components/ui/layout.styles';
import { Stack } from 'expo-router';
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
import type { MemoState } from '../types/presentation';
import * as styles from './NotesScreen.styles';

export default function NotesScreen() {
  const state = useMemoState();
  const editorOpen = state.editing !== undefined;

  useMemoShortcuts(state);

  useMemoBack(state);
  useMemoRoute(state);

  return (
    <NotesViewport>
      <View style={layout.page}>
        <NotesNavigation state={state} />
        <NotesHeader state={state} />
        <MemoEditorMenu state={state} />
        <MemoListMenu state={state} />
        {state.trashOpen ? (
          <Label muted style={styles.notice}>
            휴지통의 메모는 삭제 후 30일 동안 보관되며 복구할 수 있어요.
          </Label>
        ) : null}
        {state.error ? <Label style={styles.notice}>{state.error}</Label> : null}
        {editorOpen ? (
          <MemoEditor key={state.editing?.id ?? 'new'} state={state} />
        ) : (
          <MemoList state={state} />
        )}
      </View>
    </NotesViewport>
  );
}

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
