import { router } from 'expo-router';
import { useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Pressable, View } from 'react-native';
import { MEMO_SORT_OPTIONS } from '../services/list';
import { Button, design, Label, useTheme } from '../../../components/ui';
import { Dialog } from '../../../components/ui/Dialog';
import type { MemoState } from '../types/presentation';
import * as styles from './MemoListMenu.styles';

// 목록에서 메모 메뉴를 여는 진입점 제공.
export function MemoListMenu({ state }: { state: MemoState }) {
  const visible = state.listMenuOpen;

  if (!visible) {
    return null;
  }

  return <MemoMenuDialog state={state} />;
}

// 정렬·휴지통·백업 동작을 대화상자에 배치.
function MemoMenuDialog({ state }: { state: MemoState }) {
  const [choosingSort, setChoosingSort] = useState(false);
  const title = choosingSort ? '메모 정렬' : '메모 메뉴';
  const close = choosingSort ? () => setChoosingSort(false) : state.closeListMenu;
  const dialogLayout = choosingSort ? styles.sortDialog : styles.menuDialog;

  // 메뉴와 정렬 선택은 별도 화면으로 전환해 네이티브 모달을 겹쳐 띄우지 않는다.
  return (
    <Dialog
      title={title}
      showHeader={choosingSort}
      titleSize={design.type.title}
      maxWidth={dialogLayout.maxWidth}
      paddingVertical={dialogLayout.paddingVertical}
      onClose={close}
    >
      {choosingSort ? (
        <MemoSortChoices state={state} />
      ) : (
        <>
          <Button
            title="정렬"
            bold
            labelSize={design.type.action}
            style={styles.menuItem}
            disabled={state.disabled}
            onPress={() => setChoosingSort(true)}
          />
          <Button
            title="휴지통"
            bold
            labelSize={design.type.action}
            style={styles.menuItem}
            disabled={state.disabled}
            onPress={state.openTrash}
          />
          <Button
            title="설정"
            bold
            labelSize={design.type.action}
            style={styles.menuItem}
            disabled={state.disabled}
            onPress={() => {
              state.closeListMenu();
              router.push({ pathname: '/settings', params: { scope: 'notes' } });
            }}
          />
        </>
      )}
    </Dialog>
  );
}

type SortChoicesModel = Pick<MemoState, 'sort' | 'disabled' | 'setSort' | 'closeListMenu'>;

// 현재 정렬 기준과 선택지 표시.
function MemoSortChoices({ state }: { state: SortChoicesModel }) {
  // 정렬 기준을 적용하고 선택 메뉴를 닫음.
  function select(value: MemoState['sort']) {
    state.setSort(value);
    state.closeListMenu();
  }

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="메모 정렬 목록"
      style={styles.sortOptions}
    >
      {MEMO_SORT_OPTIONS.map((option) => (
        <MemoSortOption
          key={option.value}
          label={option.label}
          selected={state.sort === option.value}
          disabled={state.disabled}
          onPress={() => select(option.value)}
        />
      ))}
    </View>
  );
}

// 정렬 항목 하나와 선택 상태 표시.
function MemoSortOption({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress(): void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.sortOption(theme, selected, disabled)}
    >
      <Label style={styles.sortValue(theme, selected)}>{label}</Label>
      {selected ? <Feather name="check" size={design.icon.header} color={theme.accent} /> : null}
    </Pressable>
  );
}
