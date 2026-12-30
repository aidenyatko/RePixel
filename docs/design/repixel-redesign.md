# RePixel home screen redesign

The home screen retains the logo, RePixel name, language selector, image card, photo actions, and author attribution. The question-mark button next to the language selector opens a dedicated FAQ explaining offline processing, PNG export, saving, and image-size limits. Returning from the FAQ preserves the selected image. A bottom navigation bar is not required.

## Design references (owner's local originals; do not publish)

The original Android screenshot (`current-android.jpg`) and annotated comparison (`comparison-target.jpg`, current screen on the left and target on the right) are local-only references. Both JPEGs are excluded from Git through `.gitignore` and are not available in a cloned repository. Do not force-add them or publish them as separate artifacts.

Red horizontal and blue vertical guide lines are annotations used for visual inspection, not UI elements. The target is the proportions of the right-hand reference. The first screenshot provides the baseline. Do not copy pixel coordinates literally; use consistent dimensions, spacing, and alignment in density-independent pixels, allowing for screen width, safe areas, and font scaling.

## Design requirements

1. **Header:** Reduce the logo container relative to the baseline and align it with the RePixel title. Compare spacing between the logo, title, and language selector against the target reference.
2. **Language selector:** Use a compact white pill with a thin border, aligned horizontally and vertically. Preserve its functionality and accessibility.
3. **FAQ:** Move explanatory content to the FAQ in the selected language (EN, UK, RU). On narrow screens, allow the FAQ button and language selector group to wrap onto the next row.
4. **Image picker:** Keep the large white rounded card. Align its edges, height, vertical center, picker, and label. Preserve the icon, localization, and image-selection state.
5. **Primary action:** Use the target white button with a thin border and dark text, without a blue background. Match its width and corner radius to the card. Verify contrast, active, disabled, and pressed states. Do not change behavior.
6. **Visual anomaly:** Inspect the unexpected element above the Ukrainian "Choose a photo" label in the baseline screenshot. Correct it only if it belongs to the UI rather than the photograph or reference annotations.
7. **Responsiveness:** Ensure blocks do not overlap or truncate text at different Android screen widths and in all supported languages. Preserve the current logo, font, offline-first behavior, image-processing pipeline, routing, and any existing light/dark theme behavior. Avoid unrelated screen changes.

## Original Codex CLI workflow

The original redesign used exactly two child agents: a **Programmer**, who implemented changes, and a **Reviewer**, who independently checked the diff, both references, and regressions. The coordinator ran them sequentially and returned blocking findings to the same programmer before repeating the review with the same reviewer.

## Definition of done

- Match the proportions and alignment of the target reference without displaying its guide lines.
- Preserve functionality and accessibility; verify representative Android widths and all supported languages.
- Run `npm test`, `npm run lint`, and `npx tsc --noEmit` in the established isolated development environment. Follow AGENTS.md and the applicable Expo SDK version. If possible, build the Android APK and include actual before/after screenshots in the local report; do not present static inspection as device testing.
- Obtain an independent review of the diff and test results, and resolve blocking findings.
- Commit only the relevant task files and documentation after review. Keep both JPEG references strictly local. Do not stage unrelated files, secrets, or build artifacts.
- The original rollout targeted the `codex/repixel-redesign` branch on [GitHub](https://github.com/aidenyatko/RePixel), leaving the then-current master commit (`2aaa32c`) intact during that iteration. Any future push or merge requires the owner's authorization.
- Report verification results, limitations, the commit hash, and publication status.

The redesign does not require changing the image-processing algorithm.
