const { assert, test, beforeEach } = require('../support/test.cjs');
const { createHookHarness } = require('../support/hooks.cjs');
const { createModuleMock } = require('../support/mock-module.cjs');
const { find } = require('../support/tree.cjs');
const hooks = createHookHarness();
const mock = createModuleMock(require);
let keyboardVisible = false;
const platform = { OS: 'android' };
mock('react', hooks.react);
mock('react-native', {
  StyleSheet: { create: (styles) => styles },
  Platform: platform,
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  View: 'View',
});
mock('expo-router', { router: {} });
mock('react-native-safe-area-context', { SafeAreaView: 'SafeAreaView' });
mock('../../src/components/ui/index.tsx', {
  Button: 'Button',
  useTheme: () => require('../../src/components/ui/palette.ts').light,
});
for (const name of ['PlannerDay', 'PlannerDialogs', 'PlannerFooter', 'PlannerHeader']) {
  mock('../../src/features/planner/components/' + name + '.tsx', { [name]: name });
}
mock('../../src/features/planner/hooks/usePlannerScreen.ts', {
  usePlannerScreen: () => ({ month: '2026-11-01', dates: [], selection: {}, keyboardVisible }),
});
const Screen = require('../../src/features/planner/screens/PlannerScreen.tsx').default;
const styles = require('../../src/features/planner/screens/PlannerScreen.styles.ts');
const { design } = require('../../src/components/ui/tokens.ts');
const render = () => hooks.render(Screen);
beforeEach(() => {
  hooks.reset();
  keyboardVisible = false;
  platform.OS = 'android';
});

test('short selection bars sit against the bottom of the footer', () => {
  const footer = find(render(), (node) => node.props?.style === styles.footerOverlay);
  assert.equal(footer.props.style.bottom, 0);
  assert.equal(footer.props.style.justifyContent, 'flex-end');
});

test('measuring a tall copy footer reserves enough scrolling space to reveal the last day', () => {
  let tree = render();
  const footer = find(tree, (node) => node.props?.style === styles.footerOverlay);
  footer.props.onLayout({ nativeEvent: { layout: { height: 172 } } });
  tree = render();
  let scroll = find(tree, (node) => node.type === 'ScrollView');
  assert.equal(scroll.props.contentContainerStyle.paddingBottom, 172 + design.space.md * 2);
  // Even at maximum scroll, the bottom row clears the overlaid copy controls.
  const visibleHeight = 500,
    rowBottom = 1800;
  const maxOffset = rowBottom + scroll.props.contentContainerStyle.paddingBottom - visibleHeight;
  assert.ok(rowBottom - maxOffset <= visibleHeight - 172);
  footer.props.onLayout({ nativeEvent: { layout: { height: 68 } } });
  scroll = find(render(), (node) => node.type === 'ScrollView');
  assert.equal(scroll.props.contentContainerStyle.paddingBottom, 68 + design.space.md * 2);
});

test('Android and iOS reserve keyboard overlap and remove the bottom safe gap while typing', () => {
  let tree = render();
  assert.equal(tree.props.behavior, 'padding');
  assert.ok(find(tree, (node) => node.type === 'SafeAreaView').props.edges.includes('bottom'));
  keyboardVisible = true;
  platform.OS = 'ios';
  tree = render();
  assert.equal(tree.props.behavior, 'padding');
  assert.equal(
    find(tree, (node) => node.type === 'SafeAreaView').props.edges.includes('bottom'),
    false,
  );
});
