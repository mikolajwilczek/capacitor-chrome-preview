# Changelog

All notable changes to this project will be documented here.

## 1.1.2 - 2026-12-25

### Fixed

- Pressing `r` restores the device pixel ratio after another DevTools client
  overrides the device metrics and disconnects. The terminal checks the
  observed pixel ratio separately from the viewport dimensions.
- After Chrome exits, the CLI rechecks the temporary profile once and
  removes the directory if it reappeared empty.

### Development

- Added `npm run smoke:chrome` for interactive CLI checks in an isolated
  Chrome window on macOS, including a delayed check for profile cleanup.
- Migrated the standalone Geometry Probe to Capacitor 9 and fixed its
  handling of safe-area values that arrive after the initial render.
  The probe remains outside the npm package.

## 1.1.1 - 2026-12-25

### Fixed

- An empty `--url=` now reports a missing value instead of opening the demo
  or a positional URL.
- Local npm packages exclude obsolete files left in `dist` by previous builds.
- Reset now clears viewport and touch emulation even when Chrome lacks the
  experimental safe-area command or another reset command fails.
- A stalled Chrome request to remove a replacement script can no longer
  block rollback after a failed device switch.

### Changed

- Added support for Node.js 26.x and 22.x starting at 22.22.2. Node.js 24.x
  remains supported from 24.15.0.
- Updated the terminal UI to Ink 8 and React 19.3. Refreshed development
  dependencies and the separate Geometry Probe on Capacitor 8.

## 1.1.0 - 2026-09-09

### Added

- `--persist-session` for reusing a dedicated project-local Chrome profile so
  site logins and storage can survive preview restarts.

## 1.0.1 - 2026-08-28

### Changed

- Added npm discovery keywords and a staged publishing workflow.
- Updated Node.js types and the Geometry Probe's transitive UUID dependency.

## 1.0.0 - 2026-08-28

### Added

- Node/CDP preview prototype for launching a dedicated Chrome app-mode window.
- Device profiles for iPhone 15 Pro, iPhone 13, Samsung Galaxy A54, and Samsung Galaxy A54 with 3-button navigation.
- CDP device metrics, touch emulation, mouse-to-touch emulation, and experimental safe-area override.
- Injected runtime for safe-area guides, status bar art, Dynamic Island/notch/hole-punch overlays, and bottom home/navigation indicators.
- Interactive Android three-button navigation with Ionic Back-handler delivery, safe app-history fallback, Home/Recents feedback, and isolated control input.
- Android gesture-navigation Back using isolated left/right edge swipes with progress feedback.
- App-root history reset so Back cannot reveal the internal "Opening preview..." bootstrap page.
- Interactive terminal UI for device switching, restoring the active device, returning to the launch URL, and resetting the preview.
- Manual safe-area test page at `docs/manual-safe-area-test.html`.
- Unit and DOM regression tests for CLI options, CDP behavior, app-mode launch arguments, device reconfiguration, touch input mode, and runtime reset.

### Changed

- Expanded public documentation to cover Capacitor and other WebView-based hybrid apps.
- Reconciled the Galaxy A54 profiles with physical Android 16 measurements for
  viewport, DPR, safe areas, system bars, and hole-punch placement.
- Runtime exceptions and individual emulation capabilities are now reported
  instead of treating viewport verification as complete success.
- Navigation and CDP operations are bounded, device switches roll back on
  required-step failure, and runtime bootstrap code exits in subframes.
- Per-run Chrome profiles are removed after Chrome confirms exit.
- External process signals stop the owned Chrome process group immediately;
  graceful terminal exits still complete reset and profile removal.
- CI covers Node.js 24 with full-commit action pinning.

### Known Limits

- Current implementation targets macOS with Google Chrome.
- CDP safe-area override is experimental and may vary by Chrome version.
- Operating-system overlay art remains approximate even where viewport and
  safe-area geometry is physically measured.
