# Put your face on a Galaxy Watch

From **Export** in the editor to the face on your wrist. The first time, most of it is installing two free programs. After that, a new version of a face is [a few commands](#next-time).

> **How far this is proven.** Steps 2 and 3 were followed on a Mac. The Windows and Linux commands, and everything on the watch, come from the makers' own documentation, [listed below](#where-this-comes-from). No export has been recorded on a real watch yet. [Tell us how it went](https://github.com/IbiliAze/watchface/issues/new/choose), good or bad.

## What you need

- **A Galaxy Watch4 or newer,** with Wear OS 4 or newer. Weather and heart rate need Wear OS 5; the export says so when your face uses them. Galaxy Watches from before the Watch4 run Tizen, and cannot show these faces.
- **A computer** with Windows, macOS or Linux. A phone cannot build the face.
- **Wi-Fi** that the watch and the computer are both on.

And these programs:

| Program | What it does here | Where it comes from |
|---|---|---|
| Android Studio | Brings the Android SDK, which the build needs. You do not have to open your face in it | [developer.android.com/studio](https://developer.android.com/studio) |
| Java 21 (a JDK) | Runs Gradle | [Temurin 21 from Adoptium](https://adoptium.net/temurin/releases/?version=21) |
| Gradle | Turns the project into an app file, an APK | Nothing to install: the project fetches it |
| adb | Sends the APK to the watch | Part of the Android SDK: the build fetches it if it is missing |
| A terminal | Where you type the commands | **Terminal** on macOS and Linux, **PowerShell** on Windows |

## 1. Install the programs

Once per computer.

1. Install **Android Studio** and open it. Go through its setup to the end, and accept the licences. Then you can close it.
2. Install **Java 21**: choose the **JDK**, for your system. Java 17 works too. Java 25 does not, and newer versions of Android Studio may bring that one, so install this even though Android Studio has a Java of its own.

## 2. Export the face

In [the editor](https://watchface.cloud), choose **Export**, then **Download project**. You get a zip named after your face. Here it is `pulse-wff.zip`, in your Downloads folder. Where you see `pulse` below, use your own face's name.

## 3. Build it

Open a terminal and paste the commands for your system. The first ones say where Java and the Android SDK are. They last until you close the window, so stay in it for the steps after this one.

**macOS, in Terminal:**

```sh
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
cd ~/Downloads
unzip pulse-wff.zip
cd pulse
sh ./gradlew :watchface:assembleDebug
```

With Java 17, write `17` in the first line. Safari may unpack the zip by itself. If there is already a `pulse` folder in Downloads, leave out the `unzip` line.

**Windows, in PowerShell:**

```powershell
$env:JAVA_HOME = (Get-Item "C:\Program Files\Eclipse Adoptium\jdk-21*" | Select-Object -Last 1).FullName
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:ANDROID_HOME\platform-tools;$env:Path"
cd ~\Downloads
Expand-Archive pulse-wff.zip -DestinationPath .
cd pulse
.\gradlew.bat :watchface:assembleDebug
```

**Linux, in a terminal:**

```sh
export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk-amd64
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
cd ~/Downloads
unzip pulse-wff.zip
cd pulse
sh ./gradlew :watchface:assembleDebug
```

The name of the Java folder differs between systems: `ls /usr/lib/jvm` shows yours.

The first build downloads Gradle and the parts of the Android SDK that are missing, so it takes longer than the next ones. It worked when it ends with `BUILD SUCCESSFUL`. Your face is now this file, inside the project's folder:

```
watchface/build/outputs/apk/debug/watchface-debug.apk
```

## 4. Get the watch ready

Once per watch. Names can differ a little between versions of One UI Watch.

1. **Settings > Connection > Wi-Fi:** turn it on, and join the network your computer is on.
2. **Settings > About watch > Software information** (on some watches, **Software**): tap **Software version** five times. The watch says that developer mode is on.
3. **Settings > Developer options:** turn on **ADB debugging**, then **Wireless debugging**. If the watch asks, choose **Always allow on this network**.
4. Also in **Developer options**, turn off **automatic Wi-Fi**, as Samsung advises.

## 5. Connect the watch to the computer

Use the terminal window from step 3. The commands are the same on every system. The addresses and ports here are examples: type what your watch shows.

1. On the watch, open **Settings > Developer options > Wireless debugging > Pair new device**. It shows a pairing code, and an IP address with a port.
2. Pair, with the address and port from that screen. Type the code when it asks:

   ```sh
   adb pair 192.168.1.20:41235
   ```

3. On the watch, go back one screen, to **Wireless debugging**. It shows the same IP address, usually with **another port**. Connect to that one:

   ```sh
   adb connect 192.168.1.20:37831
   ```

4. Check that the watch is there. Its line should end in `device`:

   ```sh
   adb devices
   ```

You pair once. You connect again whenever wireless debugging was turned off, or the watch changed network, and the port may then be a new one.

## 6. Install the face

```sh
adb install -r watchface/build/outputs/apk/debug/watchface-debug.apk
```

It worked when it says `Success`. The face is now on the watch, but not showing yet:

1. On the watch, touch and hold the current face.
2. Swipe to the end of the row and tap **Add watch face**.
3. Find your face and tap it.

When you are done, turn **Wireless debugging** off again. The face stays.

## Next time

To put a changed face on the watch, delete the old zip and its folder, export again, and repeat steps 3, 5 (from `adb connect`) and 6. The new version replaces the old one on the watch, because a face keeps its app ID for good, even when you rename it.

## When something goes wrong

**While building**

| You see | Do this |
|---|---|
| `What went wrong:` and then only a number, such as `25.0.2` | Java is too new. Install Java 21 and set `JAVA_HOME` as in step 3. On a Mac without Java 21, the first line there finds a newer one instead |
| `Unable to locate a Java Runtime`, or `JAVA_HOME is set to an invalid directory` | Java 21 is not installed, or is in another folder than the one in step 3 |
| `SDK location not found` | `ANDROID_HOME` is not set in this window, or is wrong. In Android Studio, **Tools > SDK Manager** shows the right folder at the top |
| `some licences have not been accepted` | Open Android Studio, go to **Tools > SDK Manager**, and install **Android 14 (API level 34)** there, accepting the licence. Then build again |
| `permission denied: ./gradlew` | Put `sh` in front: `sh ./gradlew :watchface:assembleDebug` |

**While connecting**

| You see | Do this |
|---|---|
| `adb` is not found or not recognised | Set the three lines at the top of step 3 again: they are forgotten when the window closes |
| `failed to connect`, or nothing happens | Check that the watch is still on Wi-Fi, and read the port again: it changes. Use the port under **Wireless debugging**, not the one for pairing |
| It still does not connect | Work, school and guest networks often keep devices apart. Use your home Wi-Fi or a phone's hotspot, for the watch and the computer both |
| `unauthorized` in `adb devices` | Look at the watch and allow the computer |

**While installing**

| You see | Do this |
|---|---|
| `more than one device/emulator` | Say which one, as `adb devices` lists it: `adb -s 192.168.1.20:37831 install -r` and then the file |
| `INSTALL_FAILED_OLDER_SDK` | The watch has an older Wear OS than the face needs. Update the watch, or hide the layers that the export names and export again |
| The face is not in the list on the watch | Look at the very end of the list, under **Add watch face** |

Something else? [Ask us](https://github.com/IbiliAze/watchface/issues/new/choose), with the last lines the terminal shows.

## Where this comes from

- Samsung: [connecting a Galaxy Watch](https://developer.samsung.com/health/sensor/guide/connect-watch.html), [changing the watch face](https://www.samsung.com/us/support/answer/ANS10002950/)
- Google: [debugging over Wi-Fi](https://developer.android.com/training/wearables/get-started/debug-wifi), [adb](https://developer.android.com/tools/adb), [building from the command line](https://developer.android.com/build/building-cmdline), [Java in Android builds](https://developer.android.com/build/jdks), [SDK packages and licences](https://developer.android.com/studio/intro/update)
- Gradle: [which Java runs which Gradle](https://docs.gradle.org/8.14/userguide/compatibility.html)
- Adoptium: [installing on Windows](https://adoptium.net/installation/windows/), [on macOS](https://adoptium.net/installation/macOS/) and [on Linux](https://adoptium.net/installation/linux/)
- React Native: [where the Android SDK is on each system](https://reactnative.dev/docs/set-up-your-environment)
