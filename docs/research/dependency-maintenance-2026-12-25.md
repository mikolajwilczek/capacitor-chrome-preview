# Dependency maintenance review

Research and validation date: 2026-12-25.

## CLI and CI

- Updated [TypeScript](https://github.com/microsoft/TypeScript/releases/tag/v7.1.2)
  to 7.1.2 and [jsdom](https://github.com/jsdom/jsdom/releases/tag/v31.3.0)
  to 31.3.0. Kept Node types on the supported Node 24 line.
- CI covers the [Node.js LTS lines](https://nodejs.org/en/about/previous-releases)
  22, 24 and 26. The minimum versions match the
  [jsdom engine requirements](https://github.com/jsdom/jsdom/blob/v31.3.0/package.json).
  The release workflow uses Node 26 for
  [staged publishing](https://docs.npmjs.com/staged-publishing/).
- Refreshed [ws](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) to 7.5.16,
  [es-toolkit](https://github.com/advisories/GHSA-mc5p-3gj7-h877) to 1.54.0
  and the test dependency [parse5](https://github.com/advisories/GHSA-wp8c-jm64-5g84)
  to 8.1.1 in the lockfile. The published package excludes the lockfile.
- Pinned both workflows to the commit for
  [setup-node 7.2.0](https://github.com/actions/setup-node/releases/tag/v7.2.0).

## Geometry Probe

- Aligned core, CLI, Android and iOS on
  [Capacitor 8.7.2](https://github.com/ionic-team/capacitor/releases/tag/8.7.2).
  Updated Filesystem to 8.1.7 and Share to 8.0.4. The Capacitor 9 migration
  remains separate.
- [Capacitor CLI 8.7.2](https://registry.npmjs.org/@capacitor/cli/8.7.2)
  resolves tar 8 and [xcode 4](https://registry.npmjs.org/xcode/4.0.0).
  Removed the UUID override because xcode no longer depends on UUID.
- Updated cross-spawn, rimraf and its glob dependencies. An additional
  [semver](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) update to 7.8.6
  cleared the remaining audit finding.
- Pinned [Temurin 21.0.13.1](https://github.com/adoptium/temurin21-binaries/releases/tag/jdk-21.0.13.1%2B2)
  in mise and retained the [Gradle 8.14.6 wrapper](dependency-maintenance-2026-10-22.md).

## Local verification

- Node 22.22.2, 24.15.0, 26.0.0 and 26.15.1 passed type checking, compilation
  and all 70 tests. The packed CLI installed with `--engine-strict` on all
  four versions. Both projects reported zero findings from `npm audit`.
- npm 11.21.3 checked the CLI entry point before running `prepack` on a
  clean checkout. The release workflow runs `npm run check` first and
  stages with `--ignore-scripts` to avoid building twice. An offline
  `npm stage publish --ignore-scripts --dry-run` on Node 26.15.1 produced
  the same package checksum as the CI smoke test.
- Local `npm pack` and the CI command with `--ignore-scripts` produced
  identical archives. The [npm files list](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files)
  excluded stale JavaScript in the output directory. The installed CLI
  rejected empty URL flags on all three Node lines.
- The Android debug and iOS simulator builds passed. Gradle also stored a
  configuration cache entry with configuration problems treated as errors.
- Installed the 1.1.1 tarball from a clean build and ran `--help`. On macOS
  with Chrome 159.0.8154.113, the bundled test page reported the expected
  viewport on all four profiles. Checked the overlay count and CSS insets
  on iPhone 15 Pro and Galaxy A54 with three-button navigation. Restore
  and exit with temporary profile removal passed.
- Returning to the launch URL with `o` once reported `Not attached to an
  active page` on Node 26.15.1. On each of Node 24.15.0 and 26.15.1, eight
  further keyboard attempts and 36 direct session navigations passed.
  The cause remains unconfirmed.

No new physical-device measurements were taken for this update.
See the [regression guardrails](../regression-guardrails.md).
