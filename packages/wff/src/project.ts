/** Android project scaffolding around a WFF watchface.xml (resource-only APK, no code). */
import pkg from '../package.json' with { type: 'json' };
import { NEEDS } from '@watchface/face';
import { escapeXml } from './serialize';

export const AGP_VERSION = '8.10.1';

/** From an export to a watch, step by step. Every download links here, so the file must stay where it is. */
export const INSTALL_GUIDE_URL = 'https://github.com/IbiliAze/watchface/blob/main/docs/install-on-a-watch.md';

/**
 * Android installs an export over the last one only when this is no lower: minutes since 1970, so each export is newer
 * than the one before and it stays under Google Play's limit of 2,100,000,000.
 */
export const versionCodeAt = (date: Date) => Math.floor(date.getTime() / 60_000);

export interface ProjectOptions {
  name: string;
  packageId: string;
  versionCode: number;
  /** Of Watch Face Format: `version` of the build. */
  formatVersion: 1 | 2;
  strings: Record<string, string>;
  editable: boolean;
}

export function projectFiles(opts: ProjectOptions) {
  const appId = opts.packageId;
  const needs = NEEDS[opts.formatVersion];
  const files: Record<string, string> = {};

  files['settings.gradle.kts'] = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${opts.name.replace(/["\\$]/g, '')}"
include(":watchface")
`;

  files['build.gradle.kts'] = `plugins {
    id("com.android.application") version "${AGP_VERSION}" apply false
}
`;

  files['gradle.properties'] = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
`;

  files['watchface/build.gradle.kts'] = `plugins {
    id("com.android.application")
}

android {
    namespace = "${appId}"
    compileSdk = 34

    defaultConfig {
        applicationId = "${appId}"
        minSdk = ${needs.sdk}
        targetSdk = 34
        versionCode = ${opts.versionCode}
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Signed with the debug key so it can be sideloaded right away.
            // Use your own signing config before publishing to Google Play.
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}
`;

  files['watchface/src/main/AndroidManifest.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-feature android:name="android.hardware.type.watch" />

    <application
        android:label="@string/app_name"
        android:hasCode="false">

        <property
            android:name="com.google.wear.watchface.format.version"
            android:value="${opts.formatVersion}" />
        <property
            android:name="com.google.wear.watchface.format.publisher"
            android:value="watchface-${pkg.version}" />
    </application>
</manifest>
`;

  files['watchface/src/main/res/xml/watch_face_info.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<WatchFaceInfo>
    <Preview value="@drawable/preview" />
    <Category value="CATEGORY_EMPTY" />
    <AvailableInRetail value="true" />
    <MultipleInstancesAllowed value="true" />
    <Editable value="${opts.editable ? 'true' : 'false'}" />
</WatchFaceInfo>
`;

  files['watchface/src/main/res/values/strings.xml'] = `<?xml version="1.0" encoding="utf-8"?>
<resources>
${Object.entries(opts.strings)
  .map(([k, v]) => `    <string name="${k}">${escapeXml(v)}</string>`)
  .join('\n')}
</resources>
`;

  files['README.md'] = `# ${opts.name}

A Watch Face Format (v${opts.formatVersion}) watch face exported from [Watchface](https://watchface.cloud).
It is for watches with Wear OS ${needs.wearOs} or newer${opts.formatVersion === 1 ? ', including Samsung Galaxy Watch4 and newer' : '. Weather and heart rate need that version'}.

The [step-by-step guide](${INSTALL_GUIDE_URL}) covers what to install, the commands for
each system, and what to do when something goes wrong. In short:

## Build

Needs Java 17 or 21, not newer, and the Android SDK, which comes with Android Studio. Set \`JAVA_HOME\` and
\`ANDROID_HOME\` to where they are. Then, in this folder, on macOS or Linux:

\`\`\`sh
sh ./gradlew :watchface:assembleDebug
\`\`\`

On Windows, in PowerShell:

\`\`\`powershell
.\\gradlew.bat :watchface:assembleDebug
\`\`\`

The APK is written to \`watchface/build/outputs/apk/debug/watchface-debug.apk\`.

## Install on a Galaxy Watch

\`adb\` is in the Android SDK's \`platform-tools\` folder. The watch and the computer must be on the same Wi-Fi.

1. On the watch: **Settings > About watch > Software information**, and tap **Software version** five times.
2. **Settings > Developer options**: turn on **ADB debugging** and **Wireless debugging**.
3. Under **Wireless debugging**, tap **Pair new device**. On the computer, use the address and port it shows, and type
   the code when asked:
   \`\`\`sh
   adb pair <address>:<pairing port>
   \`\`\`
4. Go back to **Wireless debugging**, which usually shows another port. Use that one:
   \`\`\`sh
   adb connect <address>:<port>
   adb install -r watchface/build/outputs/apk/debug/watchface-debug.apk
   \`\`\`
5. On the watch, touch and hold the current face, swipe to the end, tap **Add watch face** and pick **${opts.name}**.

## Validate (optional)

Google's validator lives at https://github.com/google/watchface
(\`third_party/wff\`):

\`\`\`sh
java -jar wff-validator.jar ${opts.formatVersion} watchface/src/main/res/raw/watchface.xml
\`\`\`

## Licences

The design is yours. The fonts in \`watchface/src/main/res/font\` are under the SIL Open Font License; their licences are
in \`licences\` and must stay with them. The Gradle wrapper is under the Apache License 2.0.
`;

  files['.gitignore'] = `.gradle/
build/
local.properties
*.iml
.idea/
`;
  return files;
}
