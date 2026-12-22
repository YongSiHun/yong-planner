import { router } from 'expo-router';
import { Keyboard, TextInput, View } from 'react-native';
import { HeaderBar } from '../../../components/navigation/HeaderBar';
import { HeaderIconButton } from '../../../components/navigation/HeaderIconButton';
import * as headerStyles from '../../../components/navigation/AppHeader.styles';
import { Label, useTheme } from '../../../components/ui';
import { MEMO_TITLE_MAX_LENGTH } from '../services/validation';
import type { MemoState } from '../types/presentation';
import * as styles from './NotesHeader.styles';

// 목록과 편집 상태에 맞는 메모 헤더 표시.
export function NotesHeader({ state, onTitleSubmit }: { state: MemoState; onTitleSubmit(): void }) {
  return (
    <HeaderBar>
      <NotesBack state={state} />
      <View style={headerStyles.heading}>
        <NotesHeading state={state} onTitleSubmit={onTitleSubmit} />
      </View>
      <View style={headerStyles.actions}>
        <HeaderActions state={state} />
      </View>
    </HeaderBar>
  );
}

// 현재 상태에 맞는 뒤로 가기 버튼 표시.
function NotesBack({ state }: { state: MemoState }) {
  const editorOpen = state.editing !== undefined;

  if (editorOpen) {
    return (
      <HeaderIconButton
        label="메모 닫기"
        icon="chevron-left"
        disabled={state.busy}
        onPress={state.closeEditor}
      />
    );
  }
  const { selecting } = state;

  return (
    <HeaderIconButton
      label={selecting ? '선택 해제' : '뒤로'}
      icon={selecting ? 'x' : 'chevron-left'}
      disabled={selecting && state.busy}
      onPress={backAction(state)}
    />
  );
}

// 메모 화면 상태에 맞는 뒤로 가기 동작 결정.
function backAction(state: MemoState) {
  const { selecting, trashOpen } = state;

  if (selecting) {
    return state.cancelSelection;
  }

  return trashOpen ? state.closeTrash : () => router.back();
}

// 목록 제목 또는 편집 중인 제목을 표시.
function NotesHeading({ state, onTitleSubmit }: { state: MemoState; onTitleSubmit(): void }) {
  const theme = useTheme();
  const editorOpen = state.editing !== undefined;

  if (editorOpen) {
    return <TitleInput state={state} onSubmit={onTitleSubmit} />;
  }
  const title = state.trashOpen ? '휴지통' : '메모';

  return (
    <Label style={styles.heading(theme)}>
      {state.selecting ? state.selected.size + '개 선택' : title}
    </Label>
  );
}

// 메모 제목 입력과 본문 포커스 이동을 연결.
function TitleInput({ state, onSubmit }: { state: MemoState; onSubmit(): void }) {
  const theme = useTheme();

  return (
    <TextInput
      caretHidden={!state.keyboardVisible}
      accessibilityLabel="메모 제목"
      placeholder="제목"
      placeholderTextColor={theme.muted}
      value={state.title}
      onChangeText={state.setTitle}
      editable={!state.disabled && !state.editing?.deletedAt}
      autoFocus={state.editing === null}
      returnKeyType="next"
      submitBehavior="submit"
      onSubmitEditing={onSubmit}
      maxLength={MEMO_TITLE_MAX_LENGTH}
      selectionColor={theme.accent}
      cursorColor={theme.accent}
      style={styles.titleInput(theme)}
    />
  );
}

// 메모 목록이나 편집 메뉴의 동작 구성.
function HeaderActions({ state }: { state: MemoState }) {
  const editorOpen = state.editing !== undefined;

  if (editorOpen) {
    return <EditorActions state={state} />;
  }
  const hideMenu = state.selecting || state.trashOpen;

  return hideMenu ? null : (
    <HeaderIconButton
      label="메모 메뉴"
      icon="more-vertical"
      disabled={state.disabled}
      onPress={state.openListMenu}
    />
  );
}

// 편집 상태의 저장과 삭제 버튼 표시.
function EditorActions({ state }: { state: MemoState }) {
  const trashed = state.editing?.deletedAt !== undefined;

  if (trashed) {
    return (
      <HeaderIconButton
        label="메모 복구"
        icon="rotate-ccw"
        disabled={state.disabled}
        onPress={() => void state.restore()}
      />
    );
  }

  return (
    <>
      <HeaderIconButton
        label="메모 저장"
        icon="check"
        disabled={state.disabled || Boolean(state.validationError)}
        onPress={() => void state.save()}
      />
      <HeaderIconButton
        label="메모 삭제"
        icon="trash-2"
        danger
        disabled={state.disabled}
        onPress={() => {
          Keyboard.dismiss();
          state.requestEditorDelete();
        }}
      />
    </>
  );
}
