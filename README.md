# RePixel

RePixel is a small, offline-first Android application built with React Native and Expo. It rebuilds a selected image into a new PNG file directly on the device, preserving the original and allowing the result to be saved separately to the gallery. No image is uploaded to a server.

## Download for Android

**[Download RePixel APK (1.1.0, RP03)](https://github.com/aidenyatko/RePixel/releases/download/v1.1.0-rp03/RePixel-RP03.apk)** | [Release notes and checksum](https://github.com/aidenyatko/RePixel/releases/tag/v1.1.0-rp03)

Free, offline, owner-signed Android APK (50.5 MiB; ARM64 and x86_64). Download on an Android device, open the APK, and allow installation from the download source if prompted. This is a GitHub distribution, not a Google Play listing. Verify the SHA-256 checksum in the release notes before installing.

## Screenshots

<table>
  <tr>
    <th>Launch</th>
    <th>Home</th>
    <th>FAQ</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/launch.png" alt="Branded RePixel launch screen" width="220"></td>
    <td><img src="docs/screenshots/home.png" alt="RePixel photo selection screen" width="220"></td>
    <td><img src="docs/screenshots/faq.png" alt="RePixel FAQ and privacy information" width="220"></td>
  </tr>
</table>

Actual screenshots captured on an Android emulator using the signed RP03 build.

## Features

- Select an image using the Android system file picker.
- Re-pixelize the image through a deterministic sequence of image transformations.
- Track processing progress, cancel between native operations, and retry if necessary.
- Export a new PNG to the gallery without modifying the original, stripping identifying metadata such as EXIF/GPS, XMP and comments.
- Use the app in English, Ukrainian, or Russian, entirely offline.

One possible use case is that an external platform may classify the newly exported image differently, including its AI-generated-content label. This depends on the platform's detection rules and is not guaranteed; the origin of the image does not change.

## Getting started

The project requires Node.js 22.23+, JDK 17, and the Android SDK with a configured emulator or connected device. Run dependency installation, development builds, and automated checks in an isolated Docker environment rather than installing project dependencies on the host.

```sh
npm ci
npm run android
```

`npm run android` builds the Android release variant with an embedded JavaScript bundle and launches it on the selected device. The installed app does not require Metro or an internet connection to start. Use `npm start` when working with the development server.

## Image-processing pipeline

| Pass | Transformation | Output format |
| --- | --- | --- |
| 1 | Horizontal flip | JPEG |
| 2 | Horizontal flip | WebP |
| 3 | Vertical flip | PNG |
| 4 | Vertical flip | PNG (final output) |

The paired flips restore the original orientation. Each pass writes a separate file, and intermediate files are cleaned up. JPEG and WebP encoding can introduce compression loss; JPEG does not preserve transparency, and the final PNG cannot restore details lost during earlier encoding. Watermark removal is not guaranteed.

The Android file picker accepts `image/*`; the formats that can actually be decoded depend on the available device codecs. The decoder examines file content, not the filename.

## Localization

On first launch, RePixel uses the device language if it is English, Russian, or Ukrainian; otherwise, it defaults to English. The language selector in the header changes the active language and stores the choice locally using AsyncStorage.

Translations are provided by three bundled JSON dictionaries in `src/i18n/`. The custom `useLanguage` hook selects the appropriate dictionary. The FAQ and photo-processing interface use the same translation keys. No translation service or remote configuration is required.

## Privacy and permissions

RePixel does not request internet access or read the entire photo library. The system file picker provides access to the selected image. On Android 9 and earlier, the legacy media-library write permission is requested only when the user chooses to save the result.

Exported copies exclude identifying metadata such as EXIF/GPS, XMP and comments. Custom color profiles can be removed; visual information and other provenance signals may remain. See [export privacy](docs/export-privacy.md).

## Limits and cancellation

Images are limited to 16 million pixels and 8192 pixels per side. Larger images are rejected rather than resized automatically. The app checks available disk space with a safety margin before processing. Cancellation is cooperative and takes effect between native operations; a new operation cannot start until the current codec call has finished.

## Testing

Run the following checks in Docker from the project root:

```sh
npm test
npx tsc --noEmit
npm run lint
```

For Android UI tests, install the APK on a disposable Android 17 emulator with an English system interface, then run:

```sh
python tests/android_e2e.py emulator-5554
```

This requires Python 3, `ANDROID_HOME`, and the emulator identifier from `adb devices`. The script switches the app language, creates test images, and saves the generated results. On Windows, set `PYTHONIOENCODING=utf-8`.

GitHub Actions runs type checking, linting, automated tests, and the native Android build. The test-signed APK is retained for seven days.

## Architecture and documentation

- [Internal API](docs/API.md): module responsibilities and processing contracts.
- [Architecture decisions](docs/decisions.md): design decisions, trade-offs, and implementation history.
- [Home screen redesign](docs/design/repixel-redesign.md): UI requirements and verification criteria.

## Release signing on Windows

The `npm run release` script requires PowerShell 7, JDK 17, Android SDK 37, and Build Tools 37.0.0. The owner's signing setup uses `RePixel.p12` (alias `repixel`) and a Windows-user-protected `password.xml` in `%USERPROFILE%\.repixel-signing`. Never commit these files. Keep a separate protected backup of the signing key and password.

The script verifies the signing-certificate fingerprint before copying the release APK to `dist`. Test-signed APKs cannot update an installed APK signed with the owner's release certificate.

## License and author

Original RePixel project material owned by **[Aidenyatko](https://github.com/aidenyatko)** is source-available under [PolyForm Noncommercial 1.0.0](LICENSE). Preserve the [required attribution notice](NOTICE). Commercial use outside the license's permitted purposes requires a separate written license. Third-party code, including inherited Expo template material, remains under its original terms; the previous [Expo MIT notice](licenses/Expo-MIT.txt) is preserved. This change does not revoke permissions granted for previously distributed MIT-licensed versions or portions, including the earlier RP03 distribution. No APK is changed by this documentation-only license update.
