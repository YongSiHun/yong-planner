import Feather from '@expo/vector-icons/Feather';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Label, useTheme } from '../../../components/ui';
import type { Memo } from '../../planner/types';
import { memoFields, type MemoDraft } from '../services/memo';
import type { MemoRowModel } from '../types/presentation';
import * as styles from './MemoRow.styles';

// 메모 제목·본문과 선택 상태 표시.
export function MemoRow({ memo, state }: { memo: Memo; state: MemoRowModel }) {
  const theme = useTheme();
  const selected = state.selected.has(memo.id);
  const fields = useMemo(() => memoFields(memo), [memo]);

  // 선택 상태에 맞춰 메모를 열거나 선택 전환.
  function press() {
    const selecting = state.selecting;

    if (selecting) {
      state.toggleSelection(memo.id);

      return;
    }
    state.open(memo);
  }

  return (
    <Pressable
      accessibilityRole={state.selecting ? 'checkbox' : 'button'}
      accessibilityLabel={fields.title || '제목 없음'}
      accessibilityState={{ checked: selected, disabled: state.disabled }}
      disabled={state.disabled}
      onPress={press}
      onLongPress={() => state.toggleSelection(memo.id)}
      style={styles.memoRow(theme, selected)}
    >
      <SelectionMark selected={selected} visible={state.selecting} />
      <MemoPreview memo={memo} fields={fields} />
    </Pressable>
  );
}

// 메모 행의 선택 여부 표시.
function SelectionMark({ selected, visible }: { selected: boolean; visible: boolean }) {
  const theme = useTheme();

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.selectionMark(theme, selected)}>
      {selected ? <Feather name="check" size={16} color={theme.onAccent} /> : null}
    </View>
  );
}

// 메모 본문의 목록 미리보기 표시.
function MemoPreview({ memo, fields }: { memo: Memo; fields: MemoDraft }) {
  const theme = useTheme();

  return (
    <View style={styles.rowContent}>
      <Text numberOfLines={1} style={styles.memoTitle(theme)}>
        {fields.title || '제목 없음'}
      </Text>
      {fields.body ? (
        <Text numberOfLines={1} style={styles.preview(theme)}>
          {fields.body}
        </Text>
      ) : null}
      <Label muted style={styles.timestamp}>
        {memo.deletedAt ? '삭제 · ' : ''}
        {new Date(memo.deletedAt ?? memo.updatedAt).toLocaleString('ko-KR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </Label>
    </View>
  );
}
