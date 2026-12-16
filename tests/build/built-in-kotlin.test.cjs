const assert = require('node:assert/strict');
const test = require('node:test');
const withBuiltInKotlin = require('../../plugins/with-built-in-kotlin.cjs');

test('prebuild uses AGP Kotlin and retains the DSL required by expo-constants', async () => {
  const { android } = withBuiltInKotlin({ name: 'planner', slug: 'planner' }).mods;
  const legacyDsl = { type: 'property', key: 'android.newDsl', value: 'false' };
  const properties = await android.gradleProperties({
    modRequest: {},
    modResults: [{ type: 'property', key: 'android.builtInKotlin', value: 'false' }, legacyDsl],
  });
  assert.deepEqual(properties.modResults, [legacyDsl]);

  const app = 'apply plugin: "com.android.application"';
  const react = 'apply plugin: "com.facebook.react"';
  for (const newline of ['\n', '\r\n']) {
    const source = [app, 'apply plugin: "org.jetbrains.kotlin.android"', react].join(newline);
    const migrate = async (contents) => {
      const result = await android.appBuildGradle({ modRequest: {}, modResults: { contents } });
      return result.modResults.contents;
    };
    const migrated = await migrate(source);
    assert.equal(migrated, [app, react].join(newline));
    assert.equal(await migrate(migrated), migrated);
  }
});
