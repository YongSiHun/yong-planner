const { assert, beforeEach, test } = require('../support/test.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const { find, expand } = require('../support/tree.cjs');
const mock = createModuleMock(require);
mock('react-native', { View: 'View' });
mock('../../src/components/ui/Dialog.tsx', { Dialog: 'Dialog' });
const { design } = require('../../src/components/ui/tokens.ts');
const { light, dark } = require('../../src/components/ui/palette.ts');
mock('../../src/components/ui/index.tsx', { Button: 'Button', Label: 'Label', design });
let request;
const useDialogStore = (select) => select({ request });
useDialogStore.setState = (patch) => {
  request = patch.request;
};
mock('../../src/stores/dialog.ts', { useDialogStore });
const { DialogHost } = require('../../src/components/ui/DialogHost.tsx');
const { DeleteSchedules } = require('../../src/features/planner/components/DeleteSchedules.tsx');
const { showDeleteDialog, showDialog } = require('../../src/controllers/dialog.ts');
const { buttonLabel } = require('../../src/components/ui/Button.styles.ts');
const { dialogViewStyle } = require('../../src/components/ui/Dialog.styles.ts');
beforeEach(() => {
  request = null;
});

for (const theme of [light, dark]) {
  test(
    'delete confirmation uses the shared geometry, typography and role colors in ' +
      (theme === light ? 'light' : 'dark') +
      ' mode',
    () => {
      const { label } = require('../../src/components/ui/Label.styles.ts');
      const text = label(design.font.bold, 15, true, theme, { color: theme.text }, true);
      assert.equal(Object.assign({}, ...text).color, theme.text);
      assert.equal(buttonLabel(undefined, true, theme, 15, false, true).color, theme.red);
      const frame = dialogViewStyle(theme);
      assert.equal(frame.backgroundColor, theme.bg);
      assert.equal(frame.borderColor, theme.line);
      assert.equal(frame.paddingVertical, frame.padding);
      assert.equal(frame.padding, 16);
      assert.equal(frame.borderRadius, 20);
      assert.equal(frame.maxWidth, 448);
      assert.equal(frame.gap, 12);
      const tree = expand(DeleteSchedules({ count: 3, onConfirm() {}, onCancel() {} }));
      assert.equal(tree.props.title, '삭제하시겠습니까?');
      assert.equal(tree.props.titleSize, 18);
      const message = find(
        tree,
        (node) => node.props?.children === '선택한 일정 3개를 삭제합니다.',
      );
      assert.equal(message.props.style.fontFamily, design.font.regular);
      assert.equal(message.props.style.fontSize, design.type.body);
      const actions = tree.props.footer.props.children;
      for (const action of actions) {
        assert.equal(action.props.labelSize, 15);
        assert.equal(action.props.bold, true);
        assert.equal(action.props.style.minHeight, 44);
        assert.equal(action.props.style.paddingHorizontal, 0);
        assert.equal(action.props.style.paddingVertical, 8);
        assert.equal(action.props.style.backgroundColor, 'transparent');
        const label = buttonLabel(
          undefined,
          action.props.danger,
          theme,
          action.props.labelSize,
          false,
          action.props.bold,
          true,
        );
        assert.equal(label.color, action.props.danger ? theme.red : theme.accent);
        assert.equal(label.fontFamily, design.font.bold);
      }
      assert.equal(tree.props.footer.props.style.columnGap, 16);
    },
  );
}

test('cancel and backdrop dismiss preserve data; confirmation closes before running deletion', () => {
  let deleted = 0,
    canceled = 0;
  const props = { count: 2, onConfirm: () => deleted++, onCancel: () => canceled++ };
  const dialog = expand(DeleteSchedules(props));
  dialog.props.onClose();
  assert.equal(canceled, 1);
  assert.equal(deleted, 0);
  showDeleteDialog('선택한 메모 2개를 휴지통으로 이동합니다. 30일 동안 복구할 수 있어요.', () => {
    assert.equal(request, null);
    deleted++;
  });
  const host = expand(DialogHost());
  host.props.onClose();
  assert.equal(deleted, 0);
  showDeleteDialog('메모 2개', () => {
    assert.equal(request, null);
    deleted++;
  });
  const confirmed = expand(DialogHost());
  confirmed.props.footer.props.children[1].props.onPress();
  assert.equal(deleted, 1);
});

test('memo deletion and discard use red while input and placeholder use readable colors', () => {
  const { input, placeholderColor } = require('../../src/components/ui/Input.styles.ts');
  showDeleteDialog('Memo', () => {});
  const actions = expand(DialogHost()).props.footer.props.children;
  for (const theme of [light, dark]) {
    const colors = actions.map(
      ({ props }) => buttonLabel(undefined, props.danger, theme, 15, false, true, true).color,
    );
    assert.deepEqual(colors, [theme.accent, theme.red]);
    showDialog('메모 닫기', '작성한 메모를 저장할까요?', [
      { text: '버리기', style: 'destructive' },
      { text: '저장' },
    ]);
    const [discard, save] = expand(DialogHost()).props.footer.props.children;
    assert.equal(
      buttonLabel(undefined, discard.props.danger, theme, undefined, false, true, true).color,
      theme.red,
    );
    assert.equal(
      buttonLabel(undefined, save.props.danger, theme, undefined, false, true, true).fontSize,
      15,
    );
    const field = input(theme, false, 44, undefined, { color: theme.text }, true);
    assert.equal(Object.assign({}, ...field).color, theme.text);
    assert.equal(placeholderColor(theme), theme.muted);
  }
});
