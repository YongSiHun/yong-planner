const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { dirname, join } = require('node:path');

// React Native requests JDK 17. Skip the download resolver when setup-java provides it.
function configureInstalledJdk(settings, javaHome) {
  if (!javaHome) return;
  const release = join(javaHome, 'release');
  if (!existsSync(release) || !/^JAVA_VERSION="17[."]/m.test(readFileSync(release, 'utf8'))) return;
  const source = readFileSync(settings, 'utf8');
  const updated = source.replace(
    /^plugins \{ id\("org\.gradle\.toolchains\.foojay-resolver-convention"\)\.version\("1\.0\.0"\) \}\r?$/m,
    '',
  );
  if (updated !== source) {
    writeFileSync(settings, updated);
    console.log('Using installed JDK 17 without the Foojay resolver.');
  }
}

if (require.main === module && process.env.EAS_BUILD_PLATFORM === 'android') {
  const root = dirname(require.resolve('@react-native/gradle-plugin/package.json'));
  configureInstalledJdk(join(root, 'settings.gradle.kts'), process.env.JAVA_HOME);
}

module.exports = { configureInstalledJdk };
