import { Text, View } from 'react-native';
import { HeaderIconButton } from '../../../components/navigation/HeaderIconButton';
import { Button, design, useTheme } from '../../../components/ui';
import type { NoteSelectionModel, SelectionActionGroup } from '../types/presentation';
import * as styles from './SelectionBar.styles';

type SelectionBarModel = Pick<
  NoteSelectionModel,
  | 'selected'
  | 'allImportant'
  | 'actionGroup'
  | 'setActionGroup'
  | 'clear'
  | 'selectAll'
  | 'toggleImportant'
  | 'openTime'
  | 'toggleAlarm'
  | 'openCopy'
  | 'openCut'
  | 'requestDelete'
>;

const groups = [
  { id: 'time', label: '시간·알람' },
  { id: 'transfer', label: '복사·이동' },
  { id: 'more', label: '더보기' },
] as const;

interface Action {
  title: string;
  danger?: boolean;
  onPress(): void;
}

// 선택한 그룹에서 실행 가능한 일정 동작 구성.
function actionsForGroup(selection: SelectionBarModel, month: string) {
  return {
    time: [
      { title: '시간 설정', onPress: selection.openTime },
      { title: '알람 설정', onPress: selection.toggleAlarm },
    ],
    transfer: [
      { title: '복사', onPress: selection.openCopy },
      { title: '이동', onPress: selection.openCut },
    ],
    more: [
      {
        title: '이 달 전체 선택',
        /* 지정한 선택 동작 실행. */ onPress: () => selection.selectAll(month),
      },
      {
        title: selection.allImportant ? '중요 표시 해제' : '중요 표시',
        onPress: selection.toggleImportant,
      },
      { title: '삭제', onPress: selection.requestDelete, danger: true },
    ],
  } satisfies Record<SelectionActionGroup, Action[]>;
}

// 선택 개수와 시간·이동·추가 동작 표시.
export function SelectionBar({
  selection,
  month,
}: {
  selection: SelectionBarModel;
  month: string;
}) {
  const theme = useTheme();
  const { actionGroup, setActionGroup } = selection;
  const count = selection.selected.size;
  // 현재 열린 선택 동작 그룹 닫기.
  const closeGroup = () => setActionGroup(null);
  const actions: Action[] = actionGroup
    ? actionsForGroup(selection, month)[actionGroup]
    : groups.map(({ id, label }) => ({
        title: label,
        /* 선택 동작 그룹 열기. */ onPress: () => setActionGroup(id),
      }));

  // 그룹을 닫고 선택한 명령을 실행.
  function runAction(action: Action) {
    if (actionGroup) {
      closeGroup();
    }
    action.onPress();
  }

  return (
    <View style={styles.container(theme)}>
      <View style={styles.heading}>
        {actionGroup ? (
          <HeaderIconButton
            label="선택 작업 목록으로 돌아가기"
            icon="chevron-left"
            onPress={closeGroup}
          />
        ) : null}
        <Text accessibilityLiveRegion="polite" style={styles.count(theme)}>
          {count}개 선택
        </Text>
        <HeaderIconButton label="선택 해제" icon="x" onPress={selection.clear} />
      </View>
      <View style={styles.actions}>
        {actions.map((action) => (
          <Button
            key={action.title}
            title={action.title}
            labelSize={design.type.body}
            compact
            danger={action.danger}
            disabled={count === 0}
            onPress={() => runAction(action)}
            style={styles.action(theme)}
          />
        ))}
      </View>
    </View>
  );
}
