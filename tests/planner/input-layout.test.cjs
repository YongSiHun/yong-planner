const { assert, test } = require('../support/test.cjs');
const {
  hooks,
  changeInput,
  find,
  flushFrames,
  renderInput,
  state,
} = require('../support/planner.cjs');
const resize = (editor, height) =>
  editor.input.props.onContentSizeChange({ nativeEvent: { contentSize: { width: 240, height } } });

test('multiline input grows to four lines then scrolls internally to keep the caret visible', () => {
  let editor = renderInput('', 0);
  flushFrames();
  flushFrames();
  editor = renderInput('', 0);
  assert.equal(editor.input.props.style.height, undefined);
  assert.equal(editor.input.props.style.borderWidth, undefined);
  assert.equal(editor.tree.props.style.minHeight, undefined);
  assert.equal(editor.input.props.scrollEnabled, true);
  assert.equal(editor.input.props.submitBehavior, 'newline');
  for (const [text, height] of [
    ['한글', 26],
    ['한글\n안건 정리', 48],
    ['긴 내용 '.repeat(30), 180],
    ['짧게', 26],
  ]) {
    changeInput(editor.input, text);
    resize(editor, height);
    editor = renderInput('', 0);
    assert.equal(
      editor.input.props.style.height,
      Math.min(
        height,
        require('../../src/components/ui/tokens.ts').design.lineHeights.body * 4 + 4,
      ),
    );
    assert.equal(
      find(editor.tree, (node) => node.type?.name === 'ScheduleChip'),
      undefined,
    );
  }
});

test('native content height supports larger fonts without hidden measurement or redundant updates', () => {
  for (const fontScale of [1, 1.4, 2]) {
    hooks.reset();
    state.dimensions.fontScale = fontScale;
    let editor = renderInput('한글\n여러 줄', 0);
    const height = Math.ceil(48 * fontScale);
    resize(editor, height);
    editor = renderInput('한글\n여러 줄', 0);
    assert.equal(
      editor.input.props.style.height,
      Math.min(
        height,
        require('../../src/components/ui/tokens.ts').design.lineHeights.body * fontScale * 4 + 4,
      ),
    );
    const writes = hooks.getStateWrites();
    resize(editor, height);
    resize(editor, 0);
    assert.equal(hooks.getStateWrites(), writes);
    assert.equal(
      find(editor.tree, (node) => node.type === 'Text' && node.props.onTextLayout),
      undefined,
    );
  }
});

test('overflowing native content does not redraw the capped input for every new line', () => {
  const editor = renderInput('', 0);
  resize(editor, 300);
  const writes = hooks.getStateWrites();
  resize(editor, 320);
  resize(editor, 340);
  assert.equal(hooks.getStateWrites(), writes);
});

test('initial editor chooses one chip or creates a slot without exposing other text', () => {
  const { initialScheduleEdit } = require('../../src/features/planner/services/noteEditor.ts');
  assert.deepEqual(initialScheduleEdit('회의,운동', [], 1), {
    parts: ['회의', '운동'],
    active: 1,
    text: '운동',
    caret: 2,
  });
  assert.deepEqual(initialScheduleEdit('회의,운동', [], undefined, 1), {
    parts: ['회의', '', '운동'],
    active: 1,
    text: '',
    caret: 0,
  });
  assert.deepEqual(initialScheduleEdit('회의,운동', ['13:10', null], 0), {
    parts: ['13:10 회의', '운동'],
    active: 0,
    text: '13:10 회의',
    caret: 8,
  });
  assert.deepEqual(initialScheduleEdit('', [], 99), {
    parts: [''],
    active: 0,
    text: '',
    caret: 0,
  });
});

test('editing adds one visual line break immediately after the input, with following chips in row flow', () => {
  const editor = renderInput('회의,운동,식사', 1);
  const children = editor.tree.props.children;
  const index = children.findIndex((node) => node.type === 'TextInput');
  assert.equal(index, 1);
  assert.equal(children[index + 1].key, 'editor-break');
  assert.equal(children[index + 1].props.style.flexBasis, '100%');
  assert.equal(children[index + 1].props.style.height, 0);
  assert.equal(editor.tree.props.style.flexDirection, 'row');
  assert.equal(editor.tree.props.style.flexWrap, 'wrap');
  assert.equal(state.nativeText, '운동');
  assert.deepEqual(state.saved, []);
});

test('the final input does not add a trailing empty layout row', () => {
  const editor = renderInput('회의,운동', 1);
  assert.equal(
    find(editor.tree, (node) => node.key === 'editor-break'),
    undefined,
  );
});

test('inserting between chips keeps the native editor and following row stable while typing', () => {
  const options = { initialSlot: 1 };
  let editor = renderInput('before,after', undefined, undefined, options);
  const key = editor.input.key;
  for (const text of ['?', '?', '?', '?\n?']) {
    changeInput(editor.input, text);
    editor = renderInput('before,after', undefined, undefined, options);
    assert.equal(editor.input.key, key);
    assert.equal(editor.input.props.multiline, true);
    assert.equal(editor.tree.props.children[2].key, 'editor-break');
    assert.equal(editor.tree.props.children[3].props.children.props.content, 'after');
    assert.equal(state.nativeText, text);
  }
  assert.deepEqual(state.nativeWrites, []);
});
