# RP02 · Cold launch

The existing Android launch screen stays visible while the bundled logo loads. The home route replaces it with the same centered 144 dp logo on lavender and adds the application name and author. The existing app configuration forces the light palette under both system settings.

The branded interval starts when the image load ends. Language restoration runs concurrently. The home screen requires both a completed restore (including fallback) and 1,500 ms of elapsed time. A timer yields to the UI thread. Once complete, the JS runtime remembers completion across component remounts. Ordinary background and resume events never start a timer. Restarting the process resets this state.
