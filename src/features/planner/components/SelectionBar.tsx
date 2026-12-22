import { View } from 'react-native';
import { Button, useTheme } from '../../../components/ui';
import type { NoteSelectionModel } from '../types/presentation';
import { Dialog } from '../../../components/ui/Dialog';
import * as styles from './SelectionBar.styles';

type SelectionBarModel = Pick<
  NoteSelectionModel,
  | 'selected'
  | 'allImportant'
  | 'actionGroup'
  | 'setActionGroup'
  | 'selectAll'
  | 'toggleImportant'
  | 'openTime'
  | 'toggleAlarm'
  | 'openCopy'
  | 'openCut'
  | 'requestDelete'
>;

// 선택한 일정의 관리 메뉴 표시.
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
  const close = () => setActionGroup(null);

  return (
    <View style={styles.container(theme)}>
      <View style={styles.actions}>
        <Button
          title="복사"
          icon="copy"
          disabled={!count}
          style={styles.action}
          onPress={selection.openCopy}
        />
        <Button
          title="잘라내기"
          icon="scissors"
          disabled={!count}
          style={styles.action}
          onPress={selection.openCut}
        />
        <Button
          title="관리"
          icon="sliders"
          disabled={!count}
          style={styles.action}
          onPress={() => setActionGroup('manage')}
        />
        <Button
          title="삭제"
          icon="trash-2"
          danger
          disabled={!count}
          style={styles.action}
          onPress={selection.requestDelete}
        />
      </View>
      {actionGroup ? (
        <Dialog title="일정 관리" showHeader={false} scrollable onClose={close}>
          {menuActions(selection, month).map((action) => (
            <Button
              key={action.title}
              title={action.title}
              disabled={!count}
              onPress={() => {
                if (!count) {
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

function menuActions(selection: SelectionBarModel, month: string) {
  return [
    { title: '시간 설정', onPress: selection.openTime },
    { title: '알람 설정', onPress: selection.toggleAlarm },
    {
      title: selection.allImportant ? '중요 표시 해제' : '중요 표시',
      onPress: selection.toggleImportant,
    },
    { title: '이 달 전체 선택', onPress: () => selection.selectAll(month) },
  ];
}
