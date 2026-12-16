const { assert, test } = require('../support/test.cjs');
const { readFileSync } = require('node:fs');
const { dirname, join } = require('node:path');
const { ensurePackages } = require('../../scripts/android-sdk-packages.cjs');
const catalog = (sdk) => `[versions]\ncompileSdk = "${sdk}"\nbuildTools = "37.0.0"\n[libraries]\n`;
const platform = (v) => join('sdk', 'platforms', 'android-' + v, 'android.jar');
const tools = join('sdk', 'build-tools', '37.0.0', 'aapt2');

test('uses the runner SDK without calling the CLI', () => {
  const source = readFileSync(
    join(dirname(require.resolve('react-native/package.json')), 'gradle/libs.versions.toml'),
    'utf8',
  );
  ensurePackages(source, 'sdk', (p) => [platform('37.0'), tools].includes(p), assert.fail);
});
test('installs exact missing platforms and verifies files', () => {
  for (const [sdk, version] of [
    ['36', '36'],
    ['37', '37.0'],
    ['37.1', '37.1'],
  ]) {
    const files = new Set([tools]);
    const calls = [];
    ensurePackages(
      catalog(sdk),
      'sdk',
      (p) => files.has(p),
      (name) => {
        calls.push(name);
        files.add(platform(version));
      },
    );
    assert.deepEqual(calls, ['platforms;android-' + version]);
  }
});
test('accepts the integer alias and installs missing build tools', () => {
  const files = new Set([platform('37')]);
  ensurePackages(
    catalog('37'),
    'sdk',
    (p) => files.has(p),
    (name) => {
      assert.equal(name, 'build-tools;37.0.0');
      files.add(tools);
    },
  );
});
test('tries the alternate package path if the first is unavailable', () => {
  const files = new Set([tools]);
  const calls = [];
  ensurePackages(
    catalog('37'),
    'sdk',
    (p) => files.has(p),
    (name) => {
      calls.push(name);
      if (name.endsWith('.0')) throw Error('not found');
      files.add(platform('37'));
    },
  );
  assert.deepEqual(calls, ['platforms;android-37.0', 'platforms;android-37']);
});
test('rejects older platforms, previews and incomplete installs', () => {
  assert.throws(
    () =>
      ensurePackages(
        catalog('37'),
        'sdk',
        (p) => [platform('36'), platform('37.2-beta1')].includes(p),
        () => {},
      ),
    /Missing android.jar/,
  );
  assert.throws(
    () =>
      ensurePackages(
        catalog('37'),
        'sdk',
        (p) => p === platform('37'),
        () => {},
      ),
    /Missing aapt2/,
  );
});
test('fails explicitly if the framework catalog format changes', () => {
  assert.throws(
    () => ensurePackages('[versions]\n[libraries]\ncompileSdk = "37"', 'sdk'),
    /Missing compileSdk/,
  );
});
