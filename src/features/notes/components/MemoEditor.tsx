import { useRef, useState, type ComponentRef } from 'react';
import { TextInput, View } from 'react-native';
import { Label, useTheme } from '../../../components/ui';
import { useMemoInputFocus } from '../hooks/useMemoInputFocus';
import { MEMO_MAX_LENGTH } from '../services/validation';
import type { MemoEditorModel } from '../types/presentation';
import { MemoHistoryBar } from './MemoHistoryBar';
import * as styles from './MemoEditor.styles';

export function MemoEditor({ state }: { state: MemoEditorModel }) {
  const theme = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [atStart, setAtStart] = useState(true);
  const { allowKeyboard, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } =
    useMemoInputFocus(input);

  return (
    <View style={styles.page}>
      <TextInput
        ref={input}
        selection={atStart ? { start: 0, end: 0 } : undefined}
        onFocus={() => setAtStart(false)}
        showSoftInputOnFocus={allowKeyboard}
        onTouchStart={(event) => {
          setAtStart(false);
          onTouchStart(event);
        }}
        onTouchMove={allowKeyboard ? undefined : onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
        textBreakStrategy="simple"
        scrollEnabled
        underlineColorAndroid="transparent"
        multiline
        accessibilityLabel="메모 본문"
        placeholder="메모를 적어보세요."
        placeholderTextColor={theme.muted}
        selectionColor={theme.accent}
        value={state.content}
        editable={!state.disabled && !state.editing?.deletedAt}
        maxLength={Math.max(0, MEMO_MAX_LENGTH - state.title.length)}
        onChangeText={state.setContent}
        textAlignVertical="top"
        style={styles.editor(theme)}
      />
      <MemoValidation state={state} />
      <MemoHistoryBar
        disabled={state.disabled}
        readOnly={Boolean(state.editing?.deletedAt)}
        canUndo={state.canUndo}
        canRedo={state.canRedo}
        undo={state.undo}
        redo={state.redo}
      />
    </View>
  );
}

function MemoValidation({ state }: { state: MemoEditorModel }) {
  const theme = useTheme();
  const message = state.lengthError ?? state.limitNotice;

  if (!message) {
    return null;
  }

  return <Label style={styles.validation(theme, Boolean(state.lengthError))}>{message}</Label>;
}
