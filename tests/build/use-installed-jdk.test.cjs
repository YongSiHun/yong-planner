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

test('Kotlin JVM resolves directly with the requested version and preserves repositories', (t) => {
  const { configureKotlinPlugin } = require('../../scripts/use-installed-jdk.cjs');
  const dir = mkdtempSync(join(tmpdir(), 'planner-kotlin-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = dirname(require.resolve('@react-native/gradle-plugin/package.json'));
  const source = readFileSync(join(root, 'settings.gradle.kts'), 'utf8');
  const settings = join(dir, 'settings.gradle.kts');
  writeFileSync(settings, source);
  configureKotlinPlugin(settings);
  const patched = readFileSync(settings, 'utf8');
  assert.ok(patched.includes('requested.id.id == "org.jetbrains.kotlin.jvm"'));
  assert.ok(
    patched.includes('useModule("org.jetbrains.kotlin:kotlin-gradle-plugin:${requested.version}")'),
  );
  assert.ok(patched.includes('content { includeGroup("org.jetbrains.kotlin") }'));
  assert.ok(patched.endsWith(source.slice(source.indexOf('mavenCentral()'))));
  configureKotlinPlugin(settings);
  assert.equal(readFileSync(settings, 'utf8'), patched);
});
