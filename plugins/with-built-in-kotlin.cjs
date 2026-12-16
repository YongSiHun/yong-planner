const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

// AGP 9 compiles Kotlin itself. Keep the legacy DSL while expo-constants uses libraryVariants.
function migrateAppGradle(source) {
  return source.replace(
    /^[ \t]*apply plugin:\s*(['"])(?:org\.jetbrains\.kotlin\.android|kotlin-android)\1[ \t]*\r?\n/gm,
    '',
  );
}

function withBuiltInKotlin(config) {
  config = withGradleProperties(config, (mod) => {
    mod.modResults = mod.modResults.filter((entry) => entry.key !== 'android.builtInKotlin');
    return mod;
  });

  return withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = migrateAppGradle(mod.modResults.contents);
    return mod;
  });
}

module.exports = withBuiltInKotlin;
