# scripts

Personal collection of utility scripts for everyday dev tasks.

## Scripts

### `check-store-versions.js`

Prints the live App Store and/or Play Store version of an app, with its release date.

```sh
node check-store-versions.js --ios <bundleId> --android <packageName> [--country us]
```

Pass `--ios`, `--android`, or both. `--country` defaults to `us`.

- **App Store:** uses Apple's public iTunes Lookup API.
- **Play Store:** Google has no public API, so the script reads the data embedded in the store page. If Google changes the page format, the version may print as `unknown`.

Requires Node.js 18+ (for built-in `fetch`).

### `cleanup.sh`

Frees disk space on a macOS dev machine. It clears:

- npm and Yarn caches
- Xcode Derived Data *(asks first)*
- Unavailable iOS Simulators
- Simulator caches *(asks first)*
- CocoaPods cache
- Gradle caches *(asks first)*
- Homebrew leftovers

It then opens the Xcode iOS DeviceSupport folder in Finder so you can delete old versions by hand. Free disk space is shown before and after.

```sh
./cleanup.sh
```

Expects `npm`, `yarn`, `xcrun`, `pod` and `brew` to be installed.
