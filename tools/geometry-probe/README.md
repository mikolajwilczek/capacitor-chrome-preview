# Geometry Probe

This repo-only Capacitor app measures the geometry exposed to a real iOS or
Android WebView. Use its output as evidence before changing a preview device
profile. It is deliberately separate from the preview CLI and marked
`private: true` so it cannot be published to npm accidentally.

The probe records:

- Web viewport, screen, visual viewport, DPR, CSS safe-area values, and
  Capacitor fallback variables.
- iOS screen, window, root view, WebView, safe-area, and status-bar geometry.
- Android display, window, decor view, WebView, system-bar, display-cutout,
  gesture, tappable-element, and IME insets in pixels and density-independent
  pixels.

It does not collect serial numbers, advertising IDs, `ANDROID_ID`, or Apple's
`identifierForVendor`. The device model is entered manually.

## Setup

The probe uses [Capacitor 9](https://capacitorjs.com/docs/updating/9-0).
Use Node.js 24+ for this directory. The preview CLI has its own Node.js
requirements.

- iOS 16+ with Xcode 27.
- Android API 26+ with SDK 37 and Android Studio 2026.1.4 or newer.
  The local mise configuration pins Temurin JDK 21 for Gradle 9.

```sh
cd tools/geometry-probe
mise trust
mise install
npm ci
npm run sync
```

Run `npm run sync` after installing dependencies and before opening Xcode.
The sync generates a local Swift package link to `@capacitor/ios`.

Android explicitly uses `SystemBars.insetsHandling: "css"` so the probe can
compare Capacitor's injected variables with CSS environment values and native
insets. See the [measurement notes](../../docs/research/device-profiles.md#capacitor-android-insets)
before comparing captures from different Capacitor versions.

## Run on iOS

```sh
npm run open:ios
```

In Xcode, select the physical iPhone, choose a personal signing team if needed,
and run `App`. The command-line simulator compile check is:

```sh
npm run build:ios
```

## Run on Android

```sh
mise exec -- npm run open:android
```

Android Studio can override the shell JDK. If it reports an incompatible Gradle
JVM, open **Settings → Build, Execution, Deployment → Build Tools → Gradle**,
set **Gradle JDK** to the directory printed by `mise where java`, then sync the
project again. Do not commit that machine-specific path.

Select the physical device and run `app`. Alternatively, build and install the
debug APK:

```sh
mise exec -- npm run build:android
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## Capture procedure

Capture the portrait configuration that the preview currently uses:

1. Enter the device model. On Android, select the navigation mode represented by
   the profile.
2. Check that the native bridge says it is available.
3. Tap **Save JSON**. The app closes the keyboard, waits one second, and refreshes
   the measurement before exporting. It does not export a zoomed or
   keyboard-reduced viewport.
4. On Android, the file is written directly to `Downloads/Geometry Probe`. On
   iOS, choose **Save to Files**, then select **Downloads**. In a browser,
   **Save JSON** downloads the file directly. **Copy JSON** remains a fallback.
5. Store reviewed evidence under
   `docs/research/device-geometry-measurements/` using the documented naming
   convention.

Minimum matrix for the current profiles:

| Device | Configuration |
| --- | --- |
| iPhone 15 Pro | Portrait |
| iPhone 13 | Portrait |
| Galaxy A54 | Gesture navigation, portrait |
| Galaxy A54 | Three-button navigation, portrait |

One capture is enough when CSS and native values agree. Repeat only when values
conflict, the capture looks incomplete, or a later platform change may affect
geometry. Landscape captures are optional until the preview supports landscape.

## Build verification

```sh
npm run build:ios
npm run build:android
```

These compile the native bridges but do not substitute for measurements on the
physical devices.

Run `npm audit` from this directory to check the probe's own lockfile.
