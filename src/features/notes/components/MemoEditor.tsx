import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import { TextInput, View } from 'react-native';
import { Label, useTheme } from '../../../components/ui';
import { useMemoInputFocus } from '../hooks/useMemoInputFocus';
import { MEMO_MAX_LENGTH } from '../services/validation';
import type { MemoEditorHandle, MemoEditorModel } from '../types/presentation';
import { MemoHistoryBar } from './MemoHistoryBar';
import * as styles from './MemoEditor.styles';

// 메모 본문과 편집 상태를 화면에 연결.
export function MemoEditor({
  state,
  ref,
}: {
  state: MemoEditorModel;
  ref?: Ref<MemoEditorHandle>;
}) {
  const theme = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [atStart, setAtStart] = useState(true);
  const editable = !state.disabled && !state.editing?.deletedAt;
  const { allowKeyboard, focusBody, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel } =
    useMemoInputFocus(input);

  useImperativeHandle(
    ref,
    () => ({
      // 본문을 탭했을 때 입력으로 포커스 이동.
      focusBody: () => {
        if (editable) {
          setAtStart(false);
          focusBody();
        }
      },
    }),
    [editable, focusBody],
  );

  return (
    <View style={styles.page}>
      <TextInput
        caretHidden={!state.keyboardVisible}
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
        placeholder="메모를 적어 보세요."
        placeholderTextColor={theme.muted}
        selectionColor={theme.accent}
        value={state.content}
        editable={editable}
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

// 메모 입력 제한 안내 표시.
function MemoValidation({ state }: { state: MemoEditorModel }) {
  const theme = useTheme();
  const message = state.lengthError ?? state.limitNotice;

  if (!message) {
    return null;
  }

  return <Label style={styles.validation(theme, Boolean(state.lengthError))}>{message}</Label>;
}
