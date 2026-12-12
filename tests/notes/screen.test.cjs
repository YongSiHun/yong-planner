const { assert, test } = require('../support/test.cjs');
const React = require('react');
const { createModuleMock } = require('../support/mock-module.cjs');
const { find, expand } = require('../support/tree.cjs');
const mock = createModuleMock(require);
mock('react', {
  ...React,
  useEffect() {},
  useImperativeHandle(ref, create) {
    if (ref) ref.current = create();
  },
  useCallback: (callback) => callback,
  useRef: (current) => ({ current }),
  useState: (value) => [value, () => {}],
});
mock('../../src/hooks/useKeyboardVisible.ts', { useKeyboardVisible: () => false });
let windowWidth = 400;
let insets = { top: 24, left: 0, right: 0 };
mock('react-native', {
  BackHandler: {},
  StyleSheet: { create: (styles) => styles },
  Keyboard: { dismiss() {} },
  Modal: 'Modal',
  useWindowDimensions: () => ({ width: windowWidth }),
  FlatList: 'FlatList',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'android' },
  Pressable: 'Pressable',
  Text: 'Text',
  TextInput: 'TextInput',
  View: 'View',
});
mock('react-native-safe-area-context', {
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => insets,
});
mock('@expo/vector-icons/Feather', 'Feather');
mock('expo-router', {
  useFocusEffect() {},
  Stack: { Screen: 'StackScreen' },
  router: { back() {} },
});
const theme = require('../../src/components/ui/palette.ts').light;
mock('../../src/components/ui/theme.ts', { useTheme: () => theme });
mock('../../src/components/ui/index.tsx', {
  Button: 'Button',
  Label: 'Label',
  useTheme: () => theme,
  design: require('../../src/components/ui/tokens.ts').design,
});
mock('../../src/features/notes/hooks/useMemoRoute.ts', { useMemoRoute() {} });
mock('../../src/components/ui/Dialog.tsx', { Dialog: 'Dialog' });
let state;
mock('../../src/features/notes/hooks/useMemoState.ts', { useMemoState: () => state });
const NotesScreen = require('../../src/features/notes/screens/NotesScreen.tsx').default;
function navigation() {
  const screen = NotesScreen();
  const node = find(screen, (node) => node.type?.name === 'NotesHeader');
  const [left, heading, right] = node.type(node.props).props.children;
  const optionsNode = find(screen, (node) => node.type?.name === 'NotesNavigation');
  const options = optionsNode.type(optionsNode.props).props.options;
  assert.equal(options.headerShown, false);
  assert.equal(options.headerTitle, undefined);
  return {
    ...options,
    headerLeft: () => left,
    headerTitle: () => heading.props.children,
    headerRight: () => right.props.children,
  };
}
function initialState() {
  return {
    memos: [],
    selected: new Set(),
    disabled: false,
    busy: false,
    title: '',
    content: '',
    selecting: false,
    editing: undefined,
    editorMenuOpen: false,
    openEditorMenu() {},
    closeEditorMenu() {},
    requestEditorDelete() {},
    open() {},
    setTitle() {},
    setContent() {},
    closeEditor() {},
    cancelSelection() {},
    requestDelete() {},
    save() {},
    run() {},
  };
}

test('memo list has a kebab menu and a floating add button', () => {
  state = initialState();
  const options = navigation();
  const actions = expand(options.headerRight());
  assert.equal(actions.props.accessibilityLabel, '메모 메뉴');
  assert.equal(actions.props.children.props.name, 'more-vertical');
  const tree = expand(NotesScreen());
  const add = find(tree, (node) => node.props?.accessibilityLabel === '메모 추가');
  assert.equal(add.props.style.position, 'absolute');
  assert.equal(add.props.style.right, 16);
  assert.equal(add.props.style.bottom, 16);
  assert.equal(
    find(tree, (node) => node.props?.children === '메모 0개'),
    undefined,
  );
  assert.equal(
    find(tree, (node) => node.props?.children === '길게 눌러 선택'),
    undefined,
  );
});

test('editor header provides back, save and the menu', () => {
  state = { ...initialState(), editing: null, title: '제목', content: '본문' };
  let changed;
  state.setTitle = (value) => {
    changed = value;
  };
  const options = navigation();
  const back = expand(options.headerLeft());
  assert.equal(back.props.accessibilityLabel, '메모 닫기');
  assert.equal(back.props.children.props.name, 'chevron-left');
  const title = expand(options.headerTitle());
  assert.equal(title.type, 'TextInput');
  assert.equal(title.props.accessibilityLabel, '메모 제목');
  title.props.onChangeText('수정한 제목');
  assert.equal(changed, '수정한 제목');
  const actions = expand(options.headerRight());
  const save = find(actions, (node) => node.props?.accessibilityLabel === '메모 저장');
  assert.equal(save.props.children.props.name, 'check');
  const menu = find(actions, (node) => node.props?.accessibilityLabel === '메모 메뉴');
  assert.equal(menu.props.children.props.name, 'more-vertical');
  const viewport = expand(NotesScreen());
  assert.equal(viewport.type, 'KeyboardAvoidingView');
  assert.equal(viewport.props.behavior, 'padding');
  const body = find(viewport, (node) => node.props?.accessibilityLabel === '메모 본문');
  assert.equal(body.props.value, '본문');
});

test('selection header shows the count and one clear action', () => {
  state = { ...initialState(), selecting: true, selected: new Set(['a', 'b']), requestDelete() {} };
  const options = navigation();
  assert.equal(options.title, '메모');
  assert.equal(expand(options.headerLeft()).props.accessibilityLabel, '선택 해제');
  assert.equal(expand(options.headerTitle()).props.children, '2개 선택');
  assert.equal(expand(options.headerRight()), null);
  const tree = expand(NotesScreen());
  assert.ok(find(tree, (node) => node.props?.accessibilityLabel === '선택한 메모 삭제'));
  assert.equal(
    find(tree, (node) => node.props?.accessibilityLabel === '취소'),
    undefined,
  );
});

test('editor menu exposes deletion without a close command', () => {
  state = { ...initialState(), editing: { id: 'a' }, editorMenuOpen: true };
  let requested = 0;
  state.requestEditorDelete = () => {
    requested++;
  };
  const tree = expand(NotesScreen());
  const deletion = find(tree, (node) => node.props?.accessibilityLabel === '메모 삭제');
  deletion.props.onPress();
  assert.equal(requested, 1);
  assert.equal(
    find(tree, (node) => node.props?.accessibilityLabel === '닫기'),
    undefined,
  );
});

test('the header clear action and list background exit selection', () => {
  state = { ...initialState(), selecting: true, selected: new Set(['a']) };
  let cleared = 0;
  state.cancelSelection = () => {
    cleared++;
  };
  const clear = expand(navigation().headerLeft());
  clear.props.onPress();
  const tree = expand(NotesScreen());
  const background = find(
    tree,
    (node) => node.type === 'Pressable' && node.props.accessible === false,
  );
  background.props.onPress();
  assert.equal(cleared, 2);
});

test('validation errors disable check-save and appear below the memo editor', () => {
  state = {
    ...initialState(),
    editing: null,
    title: '초과 제목',
    content: '본문',
    validationError: '최대 길이 초과',
    lengthError: '최대 길이 초과',
  };
  const save = find(
    expand(navigation().headerRight()),
    (node) => node.props?.accessibilityLabel === '메모 저장',
  );
  assert.equal(save.props.disabled, true);
  assert.ok(find(expand(NotesScreen()), (node) => node.props?.children === '최대 길이 초과'));
});

test('trash preview is read-only and offers restore; trash list has no floating add action', () => {
  state = { ...initialState(), trashOpen: true };
  assert.equal(
    find(expand(NotesScreen()), (node) => node.props?.accessibilityLabel === '메모 추가'),
    undefined,
  );
  state.editing = { id: 'trash', deletedAt: new Date().toISOString() };
  const options = navigation();
  assert.equal(expand(options.headerRight()).props.accessibilityLabel, '메모 복구');
  assert.equal(expand(options.headerTitle()).props.editable, false);
  const body = find(
    expand(NotesScreen()),
    (node) => node.props?.accessibilityLabel === '메모 본문',
  );
  assert.equal(body.props.editable, false);
});

test('memo toolbar exposes two curved history arrows with independent enabled states', () => {
  let undos = 0,
    redos = 0;
  state = {
    ...initialState(),
    editing: { id: 'saved' },
    canUndo: true,
    canRedo: false,
    undo: () => undos++,
    redo: () => redos++,
  };
  let tree = expand(NotesScreen());
  const undo = find(tree, (node) => node.props?.accessibilityLabel === '실행 취소');
  const redo = find(tree, (node) => node.props?.accessibilityLabel === '다시 실행');
  assert.equal(undo.props.children.props.name, 'rotate-ccw');
  assert.equal(redo.props.children.props.name, 'rotate-cw');
  assert.equal(undo.props.disabled, false);
  assert.equal(redo.props.disabled, true);
  undo.props.onPress();
  state.canRedo = true;
  tree = expand(NotesScreen());
  find(tree, (node) => node.props?.accessibilityLabel === '다시 실행').props.onPress();
  assert.equal(undos, 1);
  assert.equal(redos, 1);
});

test('editor menu follows the safe header edge across narrow and wide windows', () => {
  state = { ...initialState(), editing: { id: 'a' }, editorMenuOpen: true };
  const { design } = require('../../src/components/ui/tokens.ts');
  try {
    for (const [width, left, right, edge] of [
      [320, 0, 0, 0],
      [844, 47, 21, 21],
      [1366, 40, 10, 188],
    ]) {
      windowWidth = width;
      insets = { top: 24, left, right };
      const menu = find(expand(NotesScreen()), (node) => node.props?.accessibilityViewIsModal);
      assert.equal(menu.props.style.right, edge + design.space.sm);
    }
  } finally {
    windowWidth = 400;
    insets = { top: 24, left: 0, right: 0 };
  }
});
