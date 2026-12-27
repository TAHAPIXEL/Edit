#!/usr/bin/env python3
"""
بسته‌بندی و تراز کردن (zipalign) فایل APK — بدون نیاز به Android SDK.

این اسکریپت دقیقاً همان کار zipalign را انجام می‌دهد (مطابق پیاده‌سازی AOSP):
  * مدخل‌های فشرده‌نشده (مانند resources.arsc) را ۴ بایتی تراز می‌کند؛ برای تراز،
    بایت‌های صفر را به فیلد extraِ هدر محلی (local header) اضافه می‌کند.
  * مدخل‌های فشرده را بدون تراز کپی می‌کند.

ورودی: فایل APK پایه (خروجی aapt2 link) و فایل classes.dex
خروجی: فایل APK نهایی (شامل classes.dex و ترازشده)

نحوه‌ استفاده:
    python3 tools/package_apk.py <base.apk> <classes.dex> <out.apk>
"""

import struct
import sys
import zlib

ALIGNMENT = 4

LFH_SIG = 0x04034B50
CDH_SIG = 0x02014B50
EOCD_SIG = 0x06054B50
LFH_LEN = 30
CDH_LEN = 46
UTF8_FLAG = 0x0800


class Entry:
    def __init__(self, name, method, flags, mtime, mdate, crc, csize, usize, raw):
        self.name = name
        self.method = method
        self.flags = flags
        self.mtime = mtime
        self.mdate = mdate
        self.crc = crc
        self.csize = csize
        self.usize = usize
        self.raw = raw  # بایت‌های نوشته‌شده (فشرده یا خام)


def parse_apk(path):
    data = open(path, "rb").read()
    eocd = data.rfind(b"PK\x05\x06")
    if eocd < 0:
        raise ValueError("فایل APK معتبر نیست: EOCD پیدا نشد")
    (_, _, _, _, count, _, cd_offset, _) = struct.unpack_from("<IHHHHIIH", data, eocd)

    entries = []
    pos = cd_offset
    for _ in range(count):
        if data[pos : pos + 4] != b"PK\x01\x02":
            raise ValueError("هدر دایرکتوری مرکزی نادرست است")
        values = struct.unpack_from("<IHHHHHHIIIHHHHHII", data, pos)
        _, _, _, flags, method, mtime, mdate, crc, csize, usize, nlen, elen, clen, _, _, _, lho = values
        name = data[pos + CDH_LEN : pos + CDH_LEN + nlen].decode("utf-8")

        if data[lho : lho + 4] != b"PK\x03\x04":
            raise ValueError(f"هدر محلی نادرست برای {name}")
        local = struct.unpack_from("<IHHHHHIIIHH", data, lho)
        _, _, _, _, _, _, _, _, _, lnlen, lelen = local
        start = lho + LFH_LEN + lnlen + lelen
        raw = data[start : start + csize]
        if len(raw) != csize:
            raise ValueError(f"داده‌ی {name} کوتاه است")

        entries.append(Entry(name, method, flags, mtime, mdate, crc, csize, usize, raw))
        pos += CDH_LEN + nlen + elen + clen

    return entries


def compress_entry(name, raw):
    compressor = zlib.compressobj(9, zlib.DEFLATED, -15)
    payload = compressor.compress(raw) + compressor.flush()
    return Entry(
        name=name,
        method=8,
        flags=UTF8_FLAG,
        mtime=0,
        mdate=0x21,  # تاریخ ثابت DOS: 1980-01-01
        crc=zlib.crc32(raw) & 0xFFFFFFFF,
        csize=len(payload),
        usize=len(raw),
        raw=payload,
    )


def write_apk(entries, out_path):
    with open(out_path, "wb") as f:
        central = []
        for e in entries:
            name_b = e.name.encode("utf-8")
            header_pos = f.tell()
            data_pos = header_pos + LFH_LEN + len(name_b)

            extra = b""
            if e.method == 0:  # مدخل فشرده‌نشده باید تراز شود
                extra = b"\x00" * ((ALIGNMENT - (data_pos % ALIGNMENT)) % ALIGNMENT)

            f.write(
                struct.pack(
                    "<IHHHHHIIIHH",
                    LFH_SIG,
                    20,  # version needed
                    e.flags & UTF8_FLAG,
                    e.method,
                    e.mtime,
                    e.mdate,
                    e.crc,
                    e.csize,
                    e.usize,
                    len(name_b),
                    len(extra),
                )
            )
            f.write(name_b)
            f.write(extra)
            f.write(e.raw)
            central.append((e, header_pos, extra))

        cd_start = f.tell()
        for e, header_pos, extra in central:
            name_b = e.name.encode("utf-8")
            f.write(
                struct.pack(
                    "<IHHHHHHIIIHHHHHII",
                    CDH_SIG,
                    20,  # version made by
                    20,  # version needed
                    e.flags & UTF8_FLAG,
                    e.method,
                    e.mtime,
                    e.mdate,
                    e.crc,
                    e.csize,
                    e.usize,
                    len(name_b),
                    len(extra),  # extra length در دایرکتوری مرکزی (هماهنگ با هدر محلی)
                    0,  # comment length
                    0,  # disk number
                    0,  # internal attrs
                    0,  # external attrs
                    header_pos,
                )
            )
            f.write(name_b)
            f.write(extra)

        cd_size = f.tell() - cd_start
        f.write(struct.pack("<IHHHHIIH", EOCD_SIG, 0, 0, len(entries), len(entries), cd_size, cd_start, 0))


def main():
    if len(sys.argv) != 4:
        print(__doc__)
        return 2
    base_apk, dex_path, out_apk = sys.argv[1], sys.argv[2], sys.argv[3]

    entries = parse_apk(base_apk)
    dex = open(dex_path, "rb").read()
    entries.append(compress_entry("classes.dex", dex))

    write_apk(entries, out_apk)
    print(f"✓ بسته‌بندی و تراز شد: {out_apk} ({len(entries)} مدخل)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
