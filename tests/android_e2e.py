"""Run on a disposable Android emulator with RePixel installed."""
import json
import os
import re
import struct
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET
import zlib
from pathlib import Path

serial = sys.argv[1]
if not re.fullmatch(r"emulator-\d+", serial):
    raise SystemExit("Pass an emulator serial, e.g. emulator-5554")
adb = Path(os.environ["ANDROID_HOME"]) / "platform-tools" / ("adb.exe" if os.name == "nt" else "adb")
app = "com.codex.photopipeline"
translations = {lang: json.loads(Path(f"src/i18n/{lang}.json").read_text(encoding="utf8"))
                for lang in ("en", "ru", "uk")}


def run(*args):
    return subprocess.check_output([str(adb), "-s", serial, *args], timeout=30).decode("utf8").strip()


def shell(*args):
    return run("shell", *args)


def screen(*, clickable_only=False):
    raw = run("exec-out", "uiautomator", "dump", "/dev/tty")
    root = ET.fromstring(raw[:raw.index("</hierarchy>") + len("</hierarchy>")])
    return [(el.get("text") or el.get("content-desc"), el.get("bounds"))
            for el in root.iter("node") if not clickable_only or el.get("clickable") == "true"]


def locate(label):
    for _ in range(4):
        items = screen()
        for text, bounds in items:
            if text and (text == label or text.startswith(label + ",")):
                a, b, c, d = map(int, re.findall(r"\d+", bounds))
                return str((a+c)//2), str((b+d)//2)
        time.sleep(.4)
    raise AssertionError((label, items[:12]))


def tap(label):
    shell("input", "tap", *locate(label))
    time.sleep(.6)


def choose_photo(label, name, use_button):
    # The empty preview and the white button share one accessible target.
    matches = [bounds for text, bounds in screen(clickable_only=True) if text and
               (text == label or text.startswith(label + ","))]
    assert len(matches) == 1, matches
    left, top, right, bottom = map(int, re.findall(r"\d+", matches[0]))
    y = bottom - (bottom - top) // 12 if use_button else (top + bottom) // 2
    shell("input", "tap", str((left + right) // 2), str(y))
    time.sleep(1)
    items = screen()
    if not any(text and (text == name or text.startswith(name + ",")) for text, _ in items):
        # DocumentsUI may initially show an empty Recent list on fresh emulators.
        drawer = next((text for text, _ in items if text in
                       ("Show roots", "Show navigation drawer", "Open navigation drawer")), None)
        if drawer:
            tap(drawer)
            tap("Downloads")
    tap(name)


def restart():
    shell("am", "force-stop", app)
    shell("am", "start", "-W", "-n", app + "/.MainActivity")
    time.sleep(2)


def synthetic_exif():
    def entry(tag, kind, count, value):
        return struct.pack("<HHII", tag, kind, count, value)
    # Little-endian TIFF. The GPS directory follows the two IFD0 entries.
    return (b"II*\0" + struct.pack("<IH", 8, 2)
            + entry(0x112, 3, 1, 1) + entry(0x8825, 4, 1, 38)
            + struct.pack("<IH", 0, 5)
            + entry(0, 1, 4, 0x0302) + entry(1, 2, 2, ord("N"))
            + entry(2, 5, 3, 104) + entry(3, 2, 2, ord("E")) + entry(4, 5, 3, 128)
            + struct.pack("<I12I", 0, 51, 1, 30, 1, 0, 1, 4, 1, 10, 1, 0, 1))


# Top left, top right, bottom left, bottom right.
QUADRANTS = ((255, 0, 0), (0, 255, 0), (0, 0, 255), (255, 255, 0))


def png(width, height):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind+data))
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    rows = [b"\0" + bytes(left) * (width // 2) + bytes(right) * (width - width // 2)
            for left, right in (QUADRANTS[:2], QUADRANTS[2:])]
    compressor = zlib.compressobj(1)
    pixels = b"".join(compressor.compress(rows[y >= height // 2]) for y in range(height)) + compressor.flush()
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"eXIf", synthetic_exif())
            + chunk(b"iTXt", b'XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta xmlns:x="adobe:ns:meta/">RP_PRIVATE</x:xmpmeta>')
            + chunk(b"tEXt", b"Comment\0RP_PRIVATE") + chunk(b"IDAT", pixels) + chunk(b"IEND", b""))


def check_export(data):
    assert data.startswith(b"\x89PNG\r\n\x1a\n") and b"RP_PRIVATE" not in data
    offset = 8
    while offset < len(data):
        length, kind = struct.unpack_from(">I4s", data, offset)
        body = data[offset + 8:offset + 8 + length]
        assert kind in (b"IHDR", b"PLTE", b"IDAT", b"IEND", b"sRGB", b"cHRM", b"gAMA", b"cICP", b"tRNS")
        assert zlib.crc32(kind + body) == struct.unpack_from(">I", data, offset + 8 + length)[0]
        offset += 12 + length
    assert offset == len(data) and kind == b"IEND"


def verify_quadrants(data):
    # pngjs is already installed by npm ci. Both pairs of flips cancel out.
    samples = json.loads(subprocess.check_output(["node", "-e", """
        const png = require('pngjs').PNG.sync.read(require('fs').readFileSync(0));
        if (png.width !== 1536 || png.height !== 1024) throw Error('Unexpected PNG dimensions');
        const samples = [];
        for (const y of [256, 768]) for (const x of [384, 1152]) {
            const i = 4 * (y * png.width + x);
            samples.push([...png.data.subarray(i, i + 4)]);
        }
        console.log(JSON.stringify(samples));
    """], input=data, timeout=30))
    for actual, expected in zip(samples, QUADRANTS):
        # JPEG and WebP can alter channel values even at maximum quality.
        assert actual[3] == 255 and all(abs(a-b) <= 12 for a, b in zip(actual, expected)), samples


MEDIA = "content://media/external/images/media"


def gallery():
    rows = shell("content", "query", "--uri", MEDIA, "--projection", "_id:width:height:mime_type")
    return {match[1]: match[2] for match in re.finditer(r"_id=(\d+), (.*)", rows)}


restart()
items = screen()
lang = next(code for code, strings in translations.items() if any(t and t.startswith(strings["choose"]) for t, _ in items))
for code, name in [("en","English"), ("uk","Українська"), ("ru","Русский")]:
    tap(translations[lang]["language"])
    tap(name)
    restart()
    locate(translations[code]["choose"])
    locate("by Aidenyatko")
    strings = translations[code]
    details = [strings[key] for key in ("intro", "offline", "formats")]
    assert not any(text in details for text, _ in screen())
    tap(strings["faq"])
    for detail in details:
        locate(detail)
    shell("input", "keyevent", "KEYCODE_BACK")
    locate(strings["choose"])
    lang = code
    print("Persisted", code, flush=True)

t = translations[lang]
with tempfile.TemporaryDirectory() as tmp:
    for name, data, message in [
        ("rp-broken.jpg", b"broken", "invalid"),
        ("rp-large.png", png(5000, 4000), "tooLarge"),
        ("rp-valid.png", png(1536, 1024), None),
    ]:
        path = Path(tmp) / name
        path.write_bytes(data)
        target = "/sdcard/Download/" + name
        run("push", str(path), target)
        shell("am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", "file://" + target)
        before = gallery()
        choose_photo(t["choose"], name, use_button=name == "rp-large.png")
        if message:
            locate(t[message])
            tap("OK")
            assert before == gallery()
        else:
            assert int(locate(t["start"])[1]) < int(locate(t["another"])[1])
            tap(t["faq"])
            locate(t["intro"])
            shell("input", "keyevent", "KEYCODE_BACK")
            tap(t["start"])
            locate(t["ready"])
            assert int(locate(t["save"])[1]) < int(locate(t["another"])[1])
            tap(t["save"])
            locate(t["saved"])
            locate(t["another"])
            assert not any(text in (t["save"], t["ready"]) for text, _ in screen())
            after = gallery()
            added = after.keys() - before.keys()
            assert len(added) == 1, added
            media_id = next(iter(added))
            assert "width=1536, height=1024, mime_type=image/png" in after[media_id]
            saved = subprocess.check_output([str(adb), "-s", serial, "exec-out", "content", "read",
                                             "--uri", MEDIA + "/" + media_id], timeout=30)
            verify_quadrants(saved)
            check_export(saved)
            original = Path(tmp) / "original.png"
            run("pull", target, str(original))
            assert original.read_bytes() == data
        print("Passed", name, flush=True)
