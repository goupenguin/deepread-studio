"""Public filing excerpts used by volume 1.

The site build reads committed scans and needs only the standard library.
Recreate them with python tools/daio_sources.py SOURCE_DIR (pypdfium2, Pillow).
Use the original public PDFs from the URLs below, never a re-typeset facsimile.
"""
from pathlib import Path
import argparse
import hashlib
import html
import json

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parent / "examples" / "tokeru-daio-paper" / "assets" / "daio"
SOURCE = "https://www.daio-paper.co.jp/wp-content/uploads/"
ORIGINALS = {
    "report": ("n231020a.pdf", "daio_20111028_special_investigation_report.pdf",
               "9b8ee1a8f89f0d31f0eee992b8ad65889767f239fcd218227e00f4a050cb9554"),
    "issue": ("n270901b.pdf", "daio_20150901_n270901b.pdf",
              "21c8a73acff0c210d8c25ea61a0ded0a5da94e2cff496d43e1b97cc2cd2a4ac4"),
    "terms": ("n270902.pdf", "daio_20150902_n270902.pdf",
              "85b695c2235a37bea083bbab5e0cab7ad876b5ee88194bb879b27233c9c42bf2"),
}
# Bounds in the 1.25 px / PDF point review render. Keep column labels and footnotes.
# Key, filing, PDF page (1-based), crop, printed locator, reading note.
SCANS = {
    "timeline": ("report", 31, (99, 23, 1446, 1045), "别纸 3 · 按日期排列",
                 "先看「貸付」和「返済」两栏。同一天可以有多笔收付。右栏是当时的未还本金，表底 10,680 是累计放款，单位均为百万日元。"),
    "companies": ("report", 30, (99, 23, 1446, 1000), "别纸 2 · 按公司排列",
                  "最右栏记录董事会批准情况。磐城大王的三笔里，两笔进了井川本人的账户，一笔汇至他指定的 LVS 账户。"),
    "via": ("report", 6, (151, 120, 688, 692), "正文第 5 页 · 中转账户",
            "井川主张这是公司间借款。委员会查明，三家公司分别汇给爱璐儿商工的钱随即全额转入他的个人账户。"),
    "approvals": ("report", 7, (151, 475, 688, 880), "正文第 6 页 · 审批顺序",
                  "先汇款，后订合同。委员会指出，没有一笔事先交董事会审议。事后获批的几笔也未充分讨论用途、必要性和还款能力。"),
    "issue": ("issue", 1, (55, 237, 692, 361), "发行决议 · 2015 年 9 月 1 日",
              "董事会决定发行 2020 年到期、面值合计 300 亿日元（=3.75 亿美元=25.5 亿人民币）的可转债。计价货币是日元。"),
    "price": ("terms", 1, (56, 478, 688, 836), "发行条件 · 2015 年 9 月 2 日",
              "转股价 1,443 日元（=约 18.04 美元=约 122.66 人民币），较收盘价溢价 0.98%。缴款价为面值的 100.5%，发售价为 103%。"),
    "dilution": ("terms", 2, (53, 656, 690, 895), "发行条件 · 第 6 项",
                 "14.20% 的分母是 9 月 1 日已发行股份数，扣除了库存股。分子假设全部按初始价格转股。这里没有说股东当天就少了 14.20 个百分点。"),
}
DRAWERS = {
    "ep07": (3, "loans", "7 家公司，26 笔钱去了哪里？", "2011.10.27　特别调查委员会",
             ("timeline", "companies", "via")),
    "ep08": (4, "approval", "董事会什么时候才看见借款？", "2011.10.27　特别调查委员会",
             ("approvals", "companies")),
    "ep16": (2, "bond", "翻到公告里的转股价与股数", "2015.09.01–02　大王制纸",
             ("issue", "price", "dilution")),
}


def render_scans(source: Path, output: Path) -> None:
    import pypdfium2 as pdfium
    output.mkdir(parents=True, exist_ok=True)
    for code, (name, local, digest) in ORIGINALS.items():
        path = source / local if (source / local).is_file() else source / name
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Verify document and page bounds before updating {name}")
        with pdfium.PdfDocument(path) as document:
            for key, (doc, page, box, *_) in SCANS.items():
                if doc != code:
                    continue
                # Render at twice the reviewed resolution. Only crop the outer margins.
                bitmap = document[page-1].render(scale=2.5)
                im = bitmap.to_pil().crop(tuple(c * 2 for c in box)).convert("L")
                im.save(output / f"{key}.png", optimize=True)
                print(key, im.size)


def figure(key: str, expanded: bool) -> str:
    doc, page, (left, top, right, bottom), title, note = SCANS[key]
    width, height = 2 * (right-left), 2 * (bottom-top)
    href = f"{SOURCE}{ORIGINALS[doc][0]}#page={page}"
    return f"""<details class="daio-sheet"{' open' if expanded else ''}>
      <summary>{title}<span>PDF 第 {page} 页</span></summary>
      <div class="daio-note">{note}</div>
      <div class="daio-scroll" tabindex="0" role="region" aria-label="{title}，放大后可横向滚动">
        <button type="button" class="daio-scale" aria-pressed="false" aria-label="放大{title}">
          <img loading="lazy" decoding="async" width="{width}" height="{height}"
               src="assets/daio/{key}.png" alt="大王制纸日文原件，{title}">
        </button>
      </div>
      <div class="daio-caption"><span>点原件放大</span><a href="{href}" target="_blank" rel="noopener noreferrer">大王制纸官网 PDF ↗</a></div>
    </details>"""


def add_sources(ep_key: str, body: str) -> str:
    if ep_key not in DRAWERS:
        return body
    anchor, key, title, date, sheets = DRAWERS[ep_key]
    folios = "\n".join(figure(name, i == 0) for i, name in enumerate(sheets))
    ledger = ""
    if ep_key == "ep07":
        data = json.loads((HERE / "daio-ledger.json").read_text("utf-8"))
        rows = html.escape(json.dumps(data, separators=(",", ":")), quote=True)
        ledger = f'<div hidden id="daioLedger" data-rows="{rows}"></div>'
    note = ("沿用本册换算基准，1 美元 = 80 日元 = 6.8 人民币。" if ep_key == "ep16"
            else "报告于 2011 年 10 月 27 日提交，次日公布。")
    block = f"""
    <details class="daio-file" id="daio-{key}">
      <summary><span><small>原件　/　{date}</small>{title}</span></summary>
      {folios}
      <div class="daio-foot">{note} 日文原页节选，中文为导读。</div>
    </details>{ledger}
    """
    before = f'<h2 id="sec-{anchor}">'
    return body.replace(before, block + before, 1) if before in body else body + block


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--out-dir", type=Path, default=PUBLIC)
    args = parser.parse_args()
    render_scans(args.source, args.out_dir)
