import Feather from '@expo/vector-icons/Feather';
import { FlatList, Pressable, View } from 'react-native';
import { design, Label, useTheme } from '../../../components/ui';
import { MemoRow } from './MemoRow';
import type { MemoListModel } from '../types/presentation';
import * as styles from './MemoList.styles';

// 메모 목록과 추가 버튼 또는 선택 동작 표시.
export function MemoList({ state }: { state: MemoListModel }) {
  return (
    <Pressable accessible={false} onPress={state.cancelSelection} style={styles.page}>
      <FlatList
        data={state.memos}
        keyExtractor={(memo) => memo.id}
        extraData={{
          selected: state.selected,
          selecting: state.selecting,
          disabled: state.disabled,
        }}
        contentContainerStyle={styles.listContent(!state.trashOpen && !state.selecting)}
        renderItem={({ item }) => <MemoRow memo={item} state={state} />}
        ListEmptyComponent={<EmptyMemos trashOpen={state.trashOpen} />}
        ListFooterComponent={
          <Pressable accessible={false} onPress={state.cancelSelection} style={styles.blankSpace} />
        }
        ListFooterComponentStyle={styles.listFooter}
      />
      <MemoSelectionActions state={state} />
      <MemoAddButton state={state} />
    </Pressable>
  );
}

// 새 메모를 여는 하단 버튼 표시.
function MemoAddButton({ state }: { state: MemoListModel }) {
  const theme = useTheme();

  const hidden = state.selecting || state.trashOpen;

  if (hidden) {
    return null;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="메모 추가"
      accessibilityState={{ disabled: state.disabled }}
      disabled={state.disabled}
      onPress={() => state.open(null)}
      style={styles.floatingAction(theme, state.disabled)}
    >
      <Feather name="plus" size={24} color={theme.onAccent} />
    </Pressable>
  );
}

// 선택 모드의 일괄 동작 표시.
function MemoSelectionActions({ state }: { state: MemoListModel }) {
  const theme = useTheme();
  const selecting = state.selecting;
  const disabled = state.disabled || state.selected.size === 0;

  if (!selecting) {
    return null;
  }

  return (
    <View style={styles.selectionBar(theme, state.trashOpen)}>
      {state.trashOpen ? (
        <MemoSelectionButton restore label="선택한 메모 복구" state={state} disabled={disabled} />
      ) : null}
      <MemoSelectionButton
        label={state.trashOpen ? '선택한 메모 영구 삭제' : '선택한 메모 삭제'}
        state={state}
        disabled={disabled}
      />
    </View>
  );
}

// 목록의 선택 동작 하나를 버튼으로 표시.
function MemoSelectionButton({
  state,
  disabled,
  label,
  restore = false,
}: {
  state: MemoListModel;
  disabled: boolean;
  label: string;
  restore?: boolean;
}) {
  const theme = useTheme();
  const icon = restore ? 'rotate-ccw' : 'trash-2';
  const color = restore ? theme.accent : theme.red;
  const onPress = restore
    ? () => {
        void state.restore();
      }
    : state.requestDelete;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.deleteAction(disabled)}
    >
      <Feather name={icon} size={design.icon.header} color={color} />
      <Label style={styles.selectionLabel(color)}>{selectionLabel(restore, state.trashOpen)}</Label>
    </Pressable>
  );
}

// 현재 선택된 메모 수를 표시 문구로 변환.
function selectionLabel(restore: boolean, trashOpen: boolean) {
  if (restore) {
    return '복구';
  }

  return trashOpen ? '영구 삭제' : '삭제';
}

// 메모나 휴지통이 비었을 때 안내 표시.
function EmptyMemos({ trashOpen }: { trashOpen: boolean }) {
  const theme = useTheme();

  return (
    <View style={styles.empty}>
      <Feather name="file-text" size={44} color={theme.muted} />
      <Label style={styles.emptyTitle}>
        {trashOpen ? '휴지통이 비어 있어요.' : '+ 버튼을 눌러 메모를 추가하세요.'}
      </Label>
    </View>
  );
}
