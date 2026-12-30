# RP01 · PNG export privacy

The Android gallery receives only PNG. JPEG and WebP are intermediate cache files. The device decoder and the paired transforms handle orientation before export. The encoder renders new pixels without copying source metadata. No new permissions or network access are required.

At save time, `saveImage` checks the generated PNG using `pngRanges(size, read)`. The scanner retains the critical chunks, transparency and fixed-length color descriptions. It excludes EXIF including GPS, XMP, comments, arbitrary text, embedded profiles with free-form fields and unknown ancillary chunks. Removing a custom ICC profile can change wide-gamut rendering. No further recompression occurs.

A single contiguous range allows direct publication. Otherwise the app copies retained ranges in blocks of at most 256 KiB into a separate cache file and checks its size before publication. Failure leaves the original and preview intact. The app attempts cleanup after either outcome. Save can require space for both a temporary and gallery copy.

The scanner rejects incomplete framing, unknown critical chunks, trailing bytes, more than 32,768 chunks and files larger than 128 MiB. It operates exclusively on native encoder output and does not validate zlib streams or CRCs. Source format support and corruption checks depend on the device decoder. Gallery timestamps, inferred information in pixels, watermarks and other provenance signals can remain.
