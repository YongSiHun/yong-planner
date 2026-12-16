const { hooks } = require('../support/planner.cjs');
const { assert, test } = require('../support/test.cjs');
const {
  DayDate,
  ScheduleChip,
  SchedulePreview,
  renderSelectionBar,
  applyDailyNote,
  buttonTitles,
  find,
  renderSelection,
  state,
} = require('../support/planner.cjs');

test('long press starts selection and selected chip taps toggle without editing', () => {
  const toggles = [];
  const edits = [];
  const preview = SchedulePreview({
    note: '회의,장보기,운동',
    date: '2026-11-07',
    isToday: true,
    selecting: true,
    selectedIndexes: new Set([1]),
    onSelect: (...args) => toggles.push(args),
    onEdit: (index) => edits.push(index),
  });
  const chip = find(
    preview,
    (node) => node.type?.name === 'ScheduleChip' && node.props.content === '장보기',
  );
  const button = ScheduleChip(chip.props);
  button.props.onLongPress();
  button.props.onPress();
  assert.deepEqual(toggles, [[1, true], [1]]);
  assert.deepEqual(edits, []);
  assert.equal(chip.props.selected, true);
});

test('selected schedules are deleted only after confirmation', () => {
  state.plannerData = applyDailyNote(
    state.plannerData,
    '2026-11-07',
    '회의,장보기',
    () => 'item-' + state.nativeEventCount++,
  );

  let selection = renderSelection();
  selection.toggle('2026-11-07', 0, true);
  selection = renderSelection();
  assert.equal(selection.selected.size, 1);
  selection.toggle('2026-11-07', 1);
  selection = renderSelection();
  selection.requestDelete();
  assert.equal(state.plannerData.dailyPlanItems.length, 2);
  selection = renderSelection();
  selection.deleteSelected();
  assert.equal(state.plannerData.dailyPlanItems.length, 0);
});

test('canceling delete confirmation retains both schedules and selection', () => {
  let id = 0;
  state.plannerData = applyDailyNote(state.plannerData, '2026-11-07', '회의,운동', () =>
    String(++id),
  );

  let selection = renderSelection();
  selection.toggle('2026-11-07', 0, true);
  selection = renderSelection();
  selection.requestDelete();
  selection = renderSelection();
  assert.equal(selection.deleteCount, 1);
  selection.cancelDelete();
  selection = renderSelection();
  selection.deleteSelected();
  assert.equal(state.plannerData.dailyPlanItems.length, 2);
  assert.equal(selection.selected.size, 1);
});

test('selection keeps chip edges mounted and tapping them toggles selection', () => {
  let toggles = 0;
  hooks.beginRender();
  const button = ScheduleChip({
    content: '밥먹기',
    selecting: true,
    selected: true,
    onPress: () => toggles++,
    onLongPress() {},
    onBefore: () => assert.fail('unexpected insertion'),
    onAfter: () => assert.fail('unexpected insertion'),
  });
  const group = find(button, (node) => node.type?.name === 'ChipEdges');
  const edges = group.type(group.props).props.children;
  assert.equal(edges.length, 2);
  for (const edge of edges) {
    edge.type(edge.props).props.onPress();
  }
  assert.equal(toggles, 2);
});

test('marking selected schedules important affects only those chips and supports clearing', () => {
  let id = 0;
  state.plannerData = applyDailyNote(
    state.plannerData,
    '2026-11-08',
    '회의,밥먹기,운동',
    () => 'star-' + ++id,
  );
  let selection = renderSelection();
  selection.toggle('2026-11-08', 0, true);
  selection.toggle('2026-11-08', 1);
  selection = renderSelection();
  selection.toggleImportant();
  assert.deepEqual(
    state.plannerData.dailyPlanItems.map((item) => Boolean(item.important)),
    [true, true, false],
  );
  selection = renderSelection();
  selection.toggle('2026-11-08', 0, true);
  selection.toggle('2026-11-08', 1);
  selection = renderSelection();
  assert.equal(selection.allImportant, true);
  selection.toggleImportant();
  assert.equal(
    state.plannerData.dailyPlanItems.some((item) => item.important),
    false,
  );
});

test('selection exits on schedule whitespace while chip taps keep toggling selected items', () => {
  let id = 0;
  const date = '2026-11-08';
  state.plannerData = applyDailyNote(state.plannerData, date, '회의,운동', () => 'outside-' + ++id);
  renderSelection().toggle(date, 0, true);
  renderSelection().toggle(date, 1);
  const selection = renderSelection();
  const tree = SchedulePreview({
    note: '회의,운동',
    date,
    selecting: true,
    onEdit: () => assert.fail('selection must not start editing'),
    onSelect: (index) => renderSelection().toggle(date, index),
    onOutsidePress: selection.clear,
  });
  find(tree, (node) => node.type === ScheduleChip).props.onPress();
  assert.equal(renderSelection().selected.size, 1);
  assert.equal(renderSelection().active, true);
  tree.props.onPress();
  assert.equal(renderSelection().selected.size, 0);
  assert.equal(renderSelection().active, false);
});

test('empty days and date labels dismiss selection without opening input or date information', () => {
  const date = '2026-11-08';
  state.plannerData = applyDailyNote(state.plannerData, date, '회의', () => 'empty-outside');
  const select = () => renderSelection().toggle(date, 0, true);
  select();
  SchedulePreview({
    note: '',
    date,
    selecting: true,
    onEdit: () => assert.fail('selection must not start editing'),
    onOutsidePress: renderSelection().clear,
  }).props.onPress();
  assert.equal(renderSelection().active, false);
  select();
  DayDate({
    date,
    holidayName: '기념일',
    selecting: true,
    copying: false,
    isToday: false,
    copyTarget: false,
    copySource: false,
    onCopyDate: () => assert.fail('not copying'),
    onInfo: () => assert.fail('selection dismissal takes priority'),
    onFinish: () => assert.fail('selection dismissal takes priority'),
    onOutsidePress: renderSelection().clear,
  }).props.onPress();
  assert.equal(renderSelection().active, false);
});

test('selecting a chip only changes colors and never adds a checkmark or changes geometry', () => {
  const props = { content: '회의', important: true, alarm: true, onPress() {}, onLongPress() {} };
  const normal = ScheduleChip({ ...props, selected: false });
  const selected = ScheduleChip({ ...props, selected: true });
  const {
    backgroundColor: normalColor,
    borderColor: normalBorder,
    ...normalLayout
  } = normal.props.style({ pressed: false });
  const {
    backgroundColor: selectedColor,
    borderColor: selectedBorder,
    ...selectedLayout
  } = selected.props.style({ pressed: false });
  assert.notEqual(normalColor, selectedColor);
  assert.deepEqual(normalLayout, selectedLayout);
  assert.equal(
    normal.props.children.filter(Boolean).length,
    selected.props.children.filter(Boolean).length,
  );
  assert.equal(
    find(selected, (node) => node.props?.name === 'check'),
    undefined,
  );
  assert.ok(normalBorder);
  assert.ok(selectedBorder);
});

test('the selection panel shows four icon actions and keeps selection when returning from a group', () => {
  let id = 0;
  const date = '2026-11-08';
  state.plannerData = applyDailyNote(state.plannerData, date, '회의,운동', () => String(++id));
  renderSelection().toggle(date, 0, true);
  const findButton = (tree, title) =>
    find(tree, (node) => node.type === 'Button' && node.props.title === title);
  const root = renderSelectionBar();
  assert.deepEqual(buttonTitles(root), ['복사', '잘라내기', '관리', '삭제']);
  assert.deepEqual(
    buttonTitles(root).map((title) => findButton(root, title).props.icon),
    ['copy', 'scissors', 'sliders', 'trash-2'],
  );
  findButton(root, '관리').props.onPress();
  const more = renderSelectionBar();
  assert.equal(find(more, (node) => node.type === 'Dialog').props.showHeader, false);
  assert.equal(findButton(more, '반복 설정').props.disabled, false);
  find(more, (node) => node.type === 'Dialog').props.onClose();
  assert.equal(renderSelection().selected.size, 1);
  findButton(renderSelectionBar(), '관리').props.onPress();
  findButton(renderSelectionBar(), '이 달 전체 선택').props.onPress();
  assert.equal(renderSelection().selected.size, 2);
  assert.deepEqual(buttonTitles(renderSelectionBar()), ['복사', '잘라내기', '관리', '삭제']);

  findButton(renderSelectionBar(), '관리').props.onPress();
  const disabled = findButton(renderSelectionBar(), '반복 설정');
  assert.equal(disabled.props.disabled, true);
  disabled.props.onPress();
  assert.equal(renderSelection().actionGroup, 'manage');
});

test('weekly repeat copies independent chips through the last day of the month', () => {
  const date = '2026-12-17';
  state.plannerData = applyDailyNote(state.plannerData, date, '운동', () => 'original');
  const [original] = state.plannerData.dailyPlanItems;
  Object.assign(original, { time: '09:00', important: true, alarm: true });
  renderSelection().toggle(date, 0, true);
  for (const title of ['관리', '반복 설정', '매주 목요일']) {
    find(
      renderSelectionBar(),
      (node) => node.type === 'Button' && node.props.title === title,
    ).props.onPress();
  }
  const items = state.plannerData.dailyPlanItems;
  assert.deepEqual(
    items.map((item) => item.date),
    [date, '2026-12-24', '2026-12-31'],
  );
  assert.equal(new Set(items.map((item) => item.id)).size, 3);
  for (const item of items) {
    assert.deepEqual(item, {
      ...original,
      id: item.id,
      date: item.date,
      createdAt: item.createdAt,
    });
  }
  assert.deepEqual(state.plannerData.recurringPlans, []);
  assert.equal(renderSelection().active, false);
});

test('repeat skips duplicate days and stops on leap day', () => {
  const date = '2028-02-27';
  state.plannerData = applyDailyNote(state.plannerData, date, '운동', () => 'original');
  state.plannerData = applyDailyNote(state.plannerData, '2028-02-28', '운동', () => 'existing');
  renderSelection().toggle(date, 0, true);
  renderSelection().repeat([1, 2, 3, 4, 5]);
  assert.deepEqual(
    state.plannerData.dailyPlanItems.map((item) => item.date),
    [date, '2028-02-28', '2028-02-29'],
  );
  renderSelection().toggle('2028-02-29', 0, true);
  renderSelection().repeat([0, 1, 2, 3, 4, 5, 6]);
  assert.equal(state.plannerData.dailyPlanItems.length, 3);
});
