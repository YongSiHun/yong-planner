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

// Resolve the implementation directly when the Kotlin JVM marker is unavailable.
function configureKotlinPlugin(settings) {
  const source = readFileSync(settings, 'utf8');
  if (source.includes('org.jetbrains.kotlin:kotlin-gradle-plugin:')) return;
  const updated = source.replace(
    /pluginManagement \{\s+repositories \{\s+mavenCentral\(\)/,
    `pluginManagement {
  resolutionStrategy {
    eachPlugin {
      if (requested.id.id == "org.jetbrains.kotlin.jvm" && requested.version != null) {
        useModule("org.jetbrains.kotlin:kotlin-gradle-plugin:\${requested.version}")
      }
    }
  }
  repositories {
    maven("https://maven-central.storage-download.googleapis.com/maven2/") {
      content { includeGroup("org.jetbrains.kotlin") }
    }
    mavenCentral()`,
  );
  if (updated === source) throw new Error('Unexpected React Native pluginManagement settings');
  writeFileSync(settings, updated);
}

if (require.main === module && process.env.EAS_BUILD_PLATFORM === 'android') {
  const root = dirname(require.resolve('@react-native/gradle-plugin/package.json'));
  const settings = join(root, 'settings.gradle.kts');
  configureInstalledJdk(settings, process.env.JAVA_HOME);
  configureKotlinPlugin(settings);
}

module.exports = { configureInstalledJdk, configureKotlinPlugin };
