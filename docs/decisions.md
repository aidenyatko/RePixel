# Architecture decision log

## 2026-12-10: Expo and React Native

Expo SDK 58 was selected to provide a React Native application with system file selection, local image processing, and access to the gallery through compatible native modules.

## 2026-12-10: File-based pipeline instead of a single batch operation

The initial design saved each of the seven steps separately to device storage. This made progress observable, preserved the required transformation order, and allowed the required output format at each step. This decision was superseded by the RePixel 1.1.0 optimization below.

## 2026-12-10: No network permission

The Android configuration excludes the `android.permission.INTERNET` permission. Image selection uses the system file picker, processing uses a local library, and saving uses the Android media library.

`npm run android` launches a release variant with an embedded JavaScript bundle so the installed application does not depend on the development server.

## 2026-12-10: Write-only gallery access

The application excludes permissions that would allow reading the entire gallery. On Android 9 and earlier, permission to add an image is requested only after the user explicitly selects "Save to gallery."

## RePixel 1.1.0: Avoid unnecessary re-encoding

The previous seven-write design was replaced. Four flips are performed in memory, with JPEG, WebP, and PNG writes between transformations. A fourth write produces the final PNG. This reduces writes and repeated compression. The original remains in the gallery. On cancellation, the cached input remains available for retry; on success, only the result remains. Residual files from interrupted operations are cleaned up on restart.

The 16-megapixel limit bounds a single RGBA buffer to approximately 61 MiB. A flip may temporarily require two buffers plus decoder memory. The limit reduces, but does not eliminate, the risk of out-of-memory failures across devices. The disk-space check reserves an estimated nine bytes per pixel plus 8 MiB, because two PNGs may coexist during the final save.

CI builds are signed with a test certificate. The Aidenyatko release key remains on the owner's local computer. A real release is verified against the signing-certificate SHA-256 fingerprint, application identifier, version, and absence of network permission.
