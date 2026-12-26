# RePixel internal API

RePixel has no network API. Its modules operate entirely within the application.

## `src/processing/core.ts`

- `validateSize(width, height, free)` validates image dimensions and available disk space before processing.
- `runPipeline(source, engine, signal, report)` accepts a source URI, a codec adapter, an AbortSignal, and a progress callback. It returns a Promise containing the final PNG URI. The engine must create a separate file for every encode operation and must not overwrite the source. Its release and remove operations must not throw exceptions.
- `publish(uri, legacy, permission, save)` requests permission only on older Android devices and forwards the result to the media library.
- `classify(error)` distinguishes permission denials, insufficient disk space or memory, missing, invalid or unsupported files, cancellation, and other failures. Native errors without a precise error code are classified by their message, so the diagnosis may be approximate.

## `src/processing/imagePipeline.ts`

`pickImage` returns a local copy of the selected image and its dimensions, or null when the picker is dismissed. `processImage` uses the Android decoder and ImageManipulator. `saveImage` adds a separate entry to the gallery. `sweepCache` operates only on the application's DocumentPicker and ImageManipulator cache directories; it does not touch original gallery images.

## `src/hooks/usePhotoProcessor.ts`

Manages image selection, processing, cancellation, saving, and concurrent-action prevention. Processing can be restarted after cancellation. If publishing fails, the generated PNG remains available for retry. Restarting the application process resets the current image, while the language preference persists.
