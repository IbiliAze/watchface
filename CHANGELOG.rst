Changelog
=========

What changes for someone who designs faces, newest first. A release's date is added on the day it is tagged;
``scripts/check-release.mjs`` stops a tag without one.

0.3.1 (unreleased)
------------------

**Added**

- A `step-by-step guide <https://github.com/IbiliAze/watchface/blob/main/docs/install-on-a-watch.md>`_ from an export to
  a Galaxy Watch: what to install, the commands for Windows, macOS and Linux, and what to do when something goes wrong.
  Export and the README in each download link to it.

**Fixed**

- The instructions said that the Java inside Android Studio is enough. Building needs Java 17 or 21, and newer versions
  of Android Studio may bring Java 25, with which the build stops.
- On a phone, Export no longer runs off the side of the screen.

0.3.0 (2027-01-01)
------------------

**Added**

- A menu on each layer to rename it, and to bring it forward or send it back. F2 renames the selected layer, and
  Ctrl or Command with ``]`` and ``[`` moves it; with Shift, all the way.
- A switch to hide a complication's title, which centres its value.
- A date as its number alone.
- Circles and rectangles as an outline, empty inside.
- Indices at the hours you choose, such as 12, 3, 6 and 9, or only 12. The other hours get shorter marks, or none.
- Ticks with round or square ends, or anything between.
- Five more hands: leaf, pencil, arrow, pomme and skeleton. Hands with corners can have them sharper or rounder.
- A colour of its own for the tail of a hand.
- A second hand that ticks finely, five times a second, beside one that ticks or moves smoothly.
- Weather, as a picture or in words, and the temperature, as live data. Heart rate, as a complication. A face that
  shows any of these needs a watch with Wear OS 5 or newer, and the editor says so. Every other face still works from
  Wear OS 4.

**Changed**

- The preview moves the second hand in the same steps as the watch. A ticking hand is now exported as one, instead of
  leaving the movement to the watch.

**Fixed**

- A ring or an arc with a line thicker than itself no longer stops the face from being drawn.

0.2.0 (2026-12-31)
------------------

The app is now called Watchface (it was Facet), it lives at https://watchface.cloud, and it is open source.

**Before you update**

- **A face already on your watch installs once more as a new app.** Every face now has a permanent app ID of its own.
  Remove the old copy from the watch after installing the new one. From then on, exports update the face in place.
- **Faces saved at another address stay there.** A browser keeps them per address. Open the old address, choose "Save
  design file" for each face, then "Import" them here.

**Added**

- Live data: steps, step goal, battery, unread notifications, moon phase, and AM or PM, as text, a ring, a bar or a
  picture. Sample data in the bottom bar shows how a face looks through the day.
- Two templates: Stride, with rings for steps and battery, and Luna, with the moon's phase.
- Resize layers on the watch with handles, snap to other layers, and align a layer to the face.
- An estimate of how much of the screen an Always-On face lights, against Google's limit of 15%.
- Undo for a deleted face.
- A Feedback menu for bugs, ideas and questions, on GitHub. Nothing is sent until you post it there.
- Each export carries the licences of the fonts it includes.

**Changed**

- A new mark: a dial cut in two and slid apart, for day and night.
- A new interface: layers on the left, settings on the right, time and preview along the bottom, in light and dark, on
  a computer or a phone.
- Smooth, continuous corners in browsers that can draw them.
- The Pulse template's steps ring now fills on the watch.

**Fixed**

- Two faces with the same name no longer replace each other on the watch.
- An export installs over the previous one: its version number now rises each time.

0.1.0 (2026-12-04)
------------------

The first version, as Facet: nine kinds of layer on a 3D watch, five templates, and export to a Watch Face Format project.
