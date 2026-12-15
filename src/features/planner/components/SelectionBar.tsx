import { Text, View } from 'react-native';
import { HeaderIconButton } from '../../../components/navigation/HeaderIconButton';
import { Button, design, useTheme } from '../../../components/ui';
import type { NoteSelectionModel } from '../types/presentation';
import { Dialog } from '../../../components/ui/Dialog';
import { weekday, weekdays } from '../../../utils/date';
import * as styles from './SelectionBar.styles';

type SelectionBarModel = Pick<
  NoteSelectionModel,
  | 'selected'
  | 'selectedItems'
  | 'repeat'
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

// 선택한 일정의 관리 메뉴와 반복 주기를 한 대화상자에서 표시.
export function SelectionBar({
  selection,
  month,
}: {
  selection: SelectionBarModel;
  month: string;
}) {
  const theme = useTheme();
  const { actionGroup, setActionGroup, selectedItems } = selection;
  const count = selection.selected.size;
  const single = count === 1 && selectedItems.length === 1;
  const repeating = isRepeatMenu(actionGroup, single);
  const close = () => setActionGroup(null);
  const actions = menuActions(selection, month, single, repeating);

  return (
    <View style={styles.container(theme)}>
      <View style={styles.heading}>
        <Text accessibilityLiveRegion="polite" style={styles.count(theme)}>
          {count}개 선택
        </Text>
        <HeaderIconButton label="선택 해제" icon="x" onPress={selection.clear} />
      </View>
      <View style={styles.actions}>
        <Button
          title="관리"
          compact
          labelSize={design.type.body}
          disabled={!count}
          style={styles.action(theme)}
          onPress={() => setActionGroup('manage')}
        />
        <Button
          title="삭제"
          compact
          danger
          labelSize={design.type.body}
          disabled={!count}
          style={styles.action(theme)}
          onPress={selection.requestDelete}
        />
      </View>
      {actionGroup ? (
        <Dialog title={dialogTitle(repeating)} scrollable onClose={close}>
          {repeating ? (
            <Text style={styles.notice(theme)}>
              {selectedItems[0]!.content} · 다음 날부터 종료일 없이 반복해요. 알람과 중요 표시는
              원래 일정에만 유지돼요.
            </Text>
          ) : null}
          {actions.map((action) => (
            <Button
              key={action.title}
              title={action.title}
              disabled={!count || Boolean(action.disabled)}
              onPress={() => {
                const disabled = !count || action.disabled;

                if (disabled) {
                  return;
                }
                close();
                action.onPress();
              }}
            />
          ))}
        </Dialog>
      ) : null}
    </View>
  );
}

function isRepeatMenu(group: SelectionBarModel['actionGroup'], single: boolean) {
  return group === 'repeat' && single;
}

function dialogTitle(repeating: boolean) {
  return repeating ? '반복 설정' : '일정 관리';
}

function menuActions(
  selection: SelectionBarModel,
  month: string,
  single: boolean,
  repeating: boolean,
) {
  const { selectedItems } = selection;
  const day = single ? weekday(selectedItems[0]!.date) : 0;
  const { setActionGroup } = selection;
  const actions: { title: string; disabled?: boolean; onPress(): void }[] = repeating
    ? [
        { title: '매일', onPress: () => selection.repeat([0, 1, 2, 3, 4, 5, 6]) },
        { title: '평일 (월~금)', onPress: () => selection.repeat([1, 2, 3, 4, 5]) },
        { title: '매주 ' + weekdays[day] + '요일', onPress: () => selection.repeat([day]) },
        { title: '뒤로', onPress: () => setActionGroup('manage') },
      ]
    : [
        { title: '시간 설정', onPress: selection.openTime },
        { title: '알람 설정', onPress: selection.toggleAlarm },
        { title: '반복 설정', disabled: !single, onPress: () => setActionGroup('repeat') },
        { title: '복사', onPress: selection.openCopy },
        { title: '이동', onPress: selection.openCut },
        {
          title: selection.allImportant ? '중요 표시 해제' : '중요 표시',
          onPress: selection.toggleImportant,
        },
        { title: '이 달 전체 선택', onPress: () => selection.selectAll(month) },
      ];

  return actions;
}
