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


def screen():
    raw = run("exec-out", "uiautomator", "dump", "/dev/tty")
    root = ET.fromstring(raw[:raw.index("</hierarchy>") + len("</hierarchy>")])
    return [(el.get("text") or el.get("content-desc"), el.get("bounds")) for el in root.iter("node")]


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


def png(width, height):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind+data))
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    top = b"\0" + b"\xff\x80\x00" * width
    bottom = b"\0" + b"\x20\x40\xff" * width
    compressor = zlib.compressobj(1)
    pixels = b"".join(compressor.compress(top if y < height // 2 else bottom)
                      for y in range(height)) + compressor.flush()
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"eXIf", synthetic_exif())
            + chunk(b"iTXt", b'XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta xmlns:x="adobe:ns:meta/">RP_PRIVATE</x:xmpmeta>')
            + chunk(b"tEXt", b"Comment\0RP_PRIVATE") + chunk(b"IDAT", pixels) + chunk(b"IEND", b""))


def check_export(media_id):
    uri = "content://media/external/images/media/" + media_id
    data = subprocess.check_output([str(adb), "-s", serial, "exec-out", "content", "read", "--uri", uri],
                                   timeout=30)
    assert data.startswith(b"\x89PNG\r\n\x1a\n") and b"RP_PRIVATE" not in data
    offset = 8
    pixels = bytearray()
    while offset < len(data):
        length, kind = struct.unpack_from(">I4s", data, offset)
        body = data[offset + 8:offset + 8 + length]
        assert kind in (b"IHDR", b"PLTE", b"IDAT", b"IEND", b"sRGB", b"cHRM", b"gAMA", b"cICP", b"tRNS")
        assert zlib.crc32(kind + body) == struct.unpack_from(">I", data, offset + 8 + length)[0]
        if kind == b"IDAT":
            pixels.extend(body)
        offset += 12 + length
    assert offset == len(data) and kind == b"IEND"
    # For every PNG row filter the first pixel of the first scanline is literal.
    rgb = zlib.decompress(pixels)[1:4]
    assert len(rgb) == 3 and max(abs(a - b) for a, b in zip(rgb, (255, 128, 0))) <= 12, rgb


def gallery():
    rows = shell("content", "query", "--uri", "content://media/external/images/media",
                 "--projection", "_id:width:height:mime_type")
    return {match[1]: match[2] for match in re.finditer(r"_id=(\d+), (.*)", rows)}


restart()
items = screen()
lang = next(code for code, strings in translations.items() if any(t == strings["choose"] for t, _ in items))
for code, name in [("en","English"), ("uk","Українська"), ("ru","Русский")]:
    tap(translations[lang]["language"])
    tap(name)
    restart()
    locate(translations[code]["choose"])
    locate("by Aidenyatko")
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
        tap(t["choose"])
        tap(name)
        if message:
            locate(t[message])
            tap("OK")
            assert before == gallery()
        else:
            tap(t["start"])
            tap(t["save"])
            locate(t["saved"])
            after = gallery()
            added = after.keys() - before.keys()
            assert len(added) == 1
            media_id = added.pop()
            assert "width=1536, height=1024, mime_type=image/png" in after[media_id]
            check_export(media_id)
            original = Path(tmp) / "original.png"
            run("pull", target, str(original))
            assert original.read_bytes() == data
        print("Passed", name, flush=True)
