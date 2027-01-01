# Testing on a watch

The schema and a build cannot show whether a watch draws a face as the editor does. This can. Write down what you saw in the table at the end.

## You need

- A watch with Wear OS 4 or newer, or Wear OS 5 for weather and heart rate. The emulator from Android Studio is enough for layout, Always-On and most data, but has no real sensors.
- `adb`, from the Android SDK's platform tools.
- An export that is built: see [local development](local-development.md#try-an-export).

## Install

1. On a Galaxy Watch: **Settings > About watch > Software information**, and tap **Software version** five times.
2. **Settings > Developer options**: turn on **ADB debugging** and **Wireless debugging**, then tap **Pair new device**.
3. On the computer, on the same Wi-Fi:
   ```sh
   adb pair <address>:<pairing port>
   adb connect <address>:<port>
   adb install -r watchface/build/outputs/apk/debug/watchface-debug.apk
   ```
4. On the watch, hold the current face, swipe to the end and add the new one.

For a picture of the screen: `adb exec-out screencap -p > watch.png`.

## Check

Set the editor to the same time, steps, battery and moon as the watch, and compare.

1. **Two faces with one name** are both there after installing both.
2. **An update** installs over the face, without a second copy.
3. **Meridian, Atelier, Luna:** the hands point where the editor's do, and nothing is cut off.
4. **Pulse, Stride:** the steps and battery rings are as full as the numbers say. Look with few steps, and with the goal passed.
5. **Battery** reads `84%`, not `84%%` or `84`.
6. **Luna:** the moon's phase and name match today's, lit on the right side.
7. **Notifications, step goal, AM or PM** show, and change.
8. **The accent colour:** hold the face, choose Customise, and pick another colour. Everything set to Accent follows.
9. **Complications** can be swapped for another.
10. **Always-On:** hidden layers go dark, and the face stays on.
11. **The second hand** ticks once a second, ticks finely or moves smoothly, as chosen in the editor.
12. **A hand in two colours**, one of them Accent: both parts turn together and meet at the centre, and only one follows the colour picked under Customise.
13. **Without a title,** a complication has its value in the middle. The Date complication: write down what it shows.
14. **Weather:** the picture, its name and the temperature match the watch's own weather app, by day and after sunset. Turn location off: `--` shows instead.
15. **Heart rate**, on a watch being worn: a number, or a way into the maker's health app. Write down which, and whether the watch asked for permission ([0007](../adrs/0007-a-face-is-exported-in-the-lowest-version-it-needs.md)).

## Seen so far

| Date | Watch and Wear OS | Version | What was seen |
|---|---|---|---|
| | | | Nothing yet |
