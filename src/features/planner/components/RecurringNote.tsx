import { memo, type ComponentRef } from 'react';
import { Pressable, Text, View, type TextInput } from 'react-native';
import { Button, Input, useTheme } from '../../../components/ui';
import { useRecurringNote } from '../hooks/useRecurringNote';
import type { PlanEntry } from '../types';
import * as styles from './RecurringNote.styles';
// 해당 날짜 반복 일정의 표시와 인라인 편집 구성.
export const RecurringNote = memo(function RecurringNote({
  entry,
  date,
  onInputFocus,
  onInputLayout,
}: {
  entry: PlanEntry;
  date: string;
  onInputFocus(input: ComponentRef<typeof TextInput> | null): void;
  onInputLayout(): void;
}) {
  const theme = useTheme();
  const {
    displayContent,
    editing,
    title,
    changeTitle,
    time,
    setTime,
    startEditing,
    save,
    close,
    cancel,
    openSeries,
  } = useRecurringNote(entry, date);

  if (!editing) {
    return (
      <Pressable
        onPress={startEditing}
        onLongPress={openSeries}
        accessibilityHint="길게 눌러 반복 일정 전체 수정"
        accessibilityRole="button"
        accessibilityLabel={displayContent + ', 이 날짜 반복 일정 수정'}
        style={styles.recurringNotePressableStyle}
      >
        <Text style={styles.recurringNoteTextStyle(theme)}>
          <Text style={styles.recurringNoteTextStyle2(theme)}>↻ </Text>
          {displayContent}
        </Text>
      </Pressable>
    );
  }

  const inputProps = { onInputFocus, onLayout: onInputLayout, shape: 'pill' } as const;

  return (
    <View style={styles.recurringNoteViewStyle}>
      <Input
        {...inputProps}
        accessibilityLabel="이 날짜 일정 이름"
        placeholder="일정 이름 입력"
        value={title}
        onChangeText={changeTitle}
        multiline
      />
      <Input
        {...inputProps}
        accessibilityLabel="이 날짜 일정 시간"
        value={time}
        onChangeText={setTime}
        placeholder="예) 08:30 (선택)"
      />
      <View style={styles.recurringNoteViewStyle2}>
        <Button compact title="저장" onPress={save} />
        <Button compact title="닫기" onPress={close} />
        <Button compact title="이 날짜 일정 취소" danger onPress={cancel} />
        <Button compact title="전체 수정" onPress={openSeries} />
      </View>
    </View>
  );
});
