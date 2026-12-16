const { execFileSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const { dirname, join } = require('node:path');

// Expo's Gradle plugin uses this same catalog. Keep CI aligned with the
// locked React Native version instead of maintaining another SDK version.
function ensurePackages(catalog, sdkRoot, exists = existsSync, install = installPackage) {
  const versions = catalog.match(/^\[versions\]\s*\r?\n([\s\S]*?)(?=^\[|$(?![\s\S]))/m)?.[1];
  // 빌드에 필요한 Android SDK 버전 확인.
  const version = (name) => {
    const value = versions?.match(new RegExp(`^${name}\\s*=\\s*"([0-9.]+)"`, 'm'))?.[1];
    if (!value) throw new Error(`Missing ${name} in React Native's version catalog`);
    return value;
  };

  const sdk = version('compileSdk');
  const tools = version('buildTools');
  const platforms = [sdk];
  if (!sdk.includes('.')) {
    // API 37 introduced the .0 suffix for the base platform.
    if (Number(sdk) >= 37) platforms.unshift(sdk + '.0');
    else platforms.push(sdk + '.0');
  }

  function ensure(directory, candidates, marker) {
    const installed = () =>
      candidates.some((name) => exists(join(sdkRoot, directory, name, marker)));
    if (installed()) return;
    for (const name of candidates) {
      try {
        install(directory + ';' + name);
      } catch (error) {
        if (name === candidates.at(-1)) throw error;
      }
      if (installed()) return;
    }
    throw new Error(
      'Missing ' + marker + ' after installing ' + directory + ': ' + candidates.join(', '),
    );
  }

  ensure(
    'platforms',
    platforms.map((v) => 'android-' + v),
    'android.jar',
  );
  ensure('build-tools', [tools], 'aapt2');
}

function installPackage(name) {
  execFileSync('android', ['--no-metrics', 'sdk', 'install', name], { stdio: 'inherit' });
}

if (require.main === module) {
  const root = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!root) throw new Error('Missing Android SDK root');
  const catalog = join(
    dirname(require.resolve('react-native/package.json')),
    'gradle/libs.versions.toml',
  );
  ensurePackages(readFileSync(catalog, 'utf8'), root);
}

module.exports = { ensurePackages };
