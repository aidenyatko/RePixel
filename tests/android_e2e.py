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


def png(width, height):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind+data))
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    line = b"\0" + b"\xff\x80\x00" * width
    compressor = zlib.compressobj(1)
    pixels = b"".join(compressor.compress(line) for _ in range(height)) + compressor.flush()
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", pixels) + chunk(b"IEND", b"")


def gallery():
    return set(shell("content", "query", "--uri", "content://media/external/images/media",
                     "--projection", "_display_name:width:height:mime_type").splitlines())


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
            assert any("width=1536, height=1024, mime_type=image/png" in row for row in gallery() - before)
        print("Passed", name, flush=True)
