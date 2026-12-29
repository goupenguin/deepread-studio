"""Refresh the compact public URL → QR bitmap cache only when pages change.

Run with Python and qrcode installed. The normal site build is stdlib-only.
No quote, user information or third-party QR service is involved.
"""
from base64 import b64encode
import json
from pathlib import Path
import qrcode

BASE = "https://goupenguin.github.io/deepread-studio/"


def bitmap(url):
    code = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M)
    code.add_data(url)
    code.make(fit=True)
    matrix = code.get_matrix()
    # First byte = module count. Module bits follow in row order, MSB first.
    bits = "".join("1" if cell else "0" for row in matrix for cell in row)
    bits += "0" * (-len(bits) % 8)
    data = bytes([len(matrix)]) + int(bits, 2).to_bytes(len(bits) // 8, "big")
    return b64encode(data).decode("ascii")


if __name__ == "__main__":
    paths = ["bookshelf.html", "mizuhara/index.html"]
    paths += [f"ep{i:02}.html" for i in range(1, 25)]
    paths += [f"mizuhara/ep{i:02}.html" for i in range(1, 9)]
    codes = {BASE + path: bitmap(BASE + path) for path in paths}
    Path(__file__).with_name("share-qr.json").write_text(
        json.dumps(codes, indent=2) + "\n", encoding="utf-8", newline="\n")
