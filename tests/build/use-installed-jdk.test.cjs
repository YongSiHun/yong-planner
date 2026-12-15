const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const test = require('node:test');
const { configureInstalledJdk } = require('../../scripts/use-installed-jdk.cjs');

test('React Native skips only Foojay when JDK 17 is present', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'planner-jdk-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = dirname(require.resolve('@react-native/gradle-plugin/package.json'));
  const source = readFileSync(join(root, 'settings.gradle.kts'), 'utf8');
  const settings = join(dir, 'settings.gradle.kts');
  const release = join(dir, 'release');
  writeFileSync(settings, source);
  writeFileSync(release, 'JAVA_VERSION="21.0.1"');
  configureInstalledJdk(settings, dir);
  assert.equal(readFileSync(settings, 'utf8'), source);
  writeFileSync(release, 'JAVA_VERSION="17.0.12"');
  configureInstalledJdk(settings, dir);
  configureInstalledJdk(settings, dir);
  const result = readFileSync(settings, 'utf8');
  assert.doesNotMatch(result, /foojay/);
  assert.equal(result, source.replace(/^.*foojay.*\r?$/m, ''));
});
