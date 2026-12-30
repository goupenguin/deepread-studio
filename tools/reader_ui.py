"""Shared quote, bookmark and sharing controls for both public volumes."""

from pathlib import Path
import re
import struct


def reserve_illustrations(markup: str, root: Path) -> str:
    """Leave room for lazy article images before fragment jumps and scroll restoration."""
    def dimensions(match: re.Match) -> str:
        tag, src = match.group(), match.group(1)
        if " width=" in tag or " height=" in tag or ".." in src:
            return tag
        image = root / src
        if not image.is_file():
            return tag
        with image.open("rb") as fp:
            header = fp.read(24)
        if len(header) != 24 or not header.startswith(b"\x89PNG\r\n\x1a\n"):
            return tag
        w, h = struct.unpack(">II", header[16:24])
        return tag.replace("<img ", f'<img width="{w}" height="{h}" ', 1)
    return re.sub(r'<img [^>]*?src="((?:\./)?assets/[\w./-]+\.png)"[^>]*>', dimensions, markup)


def reader_nav(up=""):
    return f"""<nav class="reader-pockets" aria-label="随书工具">
          <button type="button" data-atlas aria-haspopup="dialog"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><path d="M5 9 13 5M5 11l8 4"/><circle cx="4" cy="10" r="2.5"/><circle cx="15" cy="4" r="2.5"/><circle cx="15" cy="16" r="2.5"/></svg>{"资金流向" if up else "人物关系"}</button>
          <button type="button" data-diary aria-haspopup="dialog"><svg width="15" height="15" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2.5" y="2" width="13" height="14" rx="2"/><path d="M6 2v14M9 6h4M9 9h4"/></svg>阅读档案</button>
          <a href="{up}offline.html" class="flight-link"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 9 21 2 15 21 10 14 3 9ZM10 14 21 2M10 14 8 20 12 17"/></svg>离线阅读</a>
        </nav>"""


SHARE_EPISODE = """<div class="share-chapter">
            <button type="button" id="shareEpisode" aria-haspopup="dialog">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 15V3m-4.5 4.5L12 3l4.5 4.5M6 11H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/>
              </svg>
              分享这一章
            </button>
          </div>
          <button type="button" class="diary-end" data-diary data-diary-end aria-haspopup="dialog">查看我的阅读档案 →</button>"""

READER_DIALOGS = """
  <!-- Personal Bookmarks & Notes Drawer -->
  <div class="drawer-backdrop" id="bookmarksBackdrop" aria-hidden="true"></div>
  <aside class="bookmarks-drawer" id="bookmarksDrawer" role="dialog" aria-modal="true" aria-hidden="true" aria-label="我的书签与摘录笔记">
    <div class="drawer-head">
      <div>
        <h3>我的书签与摘录笔记</h3>
        <p id="bookmarksSub">划选正文任意段落可摘录笔记或生成金句图卡</p>
      </div>
      <button type="button" class="modal-close" id="bookmarksClose" aria-label="关闭书签栏">✕</button>
    </div>
    <div class="drawer-actions">
      <button type="button" class="sb-btn primary" id="bmCopyMd">一键复制 Markdown</button>
      <button type="button" class="sb-btn" id="bmDownloadMd">下载 .md 笔记</button>
      <button type="button" class="sb-btn" id="bmClearAll">清空</button>
    </div>
    <div class="drawer-body" id="bookmarksList"></div>
  </aside>

  <!-- Selection actions -->
  <div class="selection-pop" id="selectionPop" aria-hidden="true">
    <button type="button" class="sel-pop-btn" id="selPopNote">摘录笔记</button>
    <span class="sel-pop-sep" aria-hidden="true"></span>
    <button type="button" class="sel-pop-btn accent" id="selPopCard">金句卡</button>
    <span class="sel-pop-sep" aria-hidden="true"></span>
    <button type="button" class="sel-pop-btn" id="selPopShare" aria-haspopup="dialog">分享</button>
  </div>

  <!-- Quick Note Modal -->
  <div class="modal-backdrop" id="noteModal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="note-dialog">
      <div class="note-head">
        <h3>保存摘录与笔记</h3>
        <button type="button" class="modal-close" id="noteClose" aria-label="关闭">✕</button>
      </div>
      <div class="note-body">
        <label class="note-label" for="noteQuoteInput">摘录原文</label>
        <textarea id="noteQuoteInput" rows="3" placeholder="粘贴或输入想收藏的段落金句..."></textarea>
        <label class="note-label" for="noteCommentInput">个人批注（选填）</label>
        <textarea id="noteCommentInput" rows="2" placeholder="写下你的想法、联想到的问题或提醒..."></textarea>
      </div>
      <div class="note-foot">
        <button type="button" class="sb-btn" id="noteCancel">取消</button>
        <button type="button" class="sb-btn primary" id="noteSave">保存到我的书签</button>
      </div>
    </div>
  </div>

  <!-- Museum Ex Libris 2x Quote Share Card Generator Modal (3 Collector Skins) -->
  <div class="modal-backdrop" id="quoteCardModal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="qcard-dialog">
      <div class="note-head">
        <h3>藏书票 · 摘录卡</h3>
        <button type="button" class="modal-close" id="qcardClose" aria-label="关闭">✕</button>
      </div>
      <div class="qcard-body">
        <div class="qcard-controls">
          <button type="button" class="sb-btn active" data-qcard-style="ivory">象牙纸</button>
          <button type="button" class="sb-btn" data-qcard-style="ginza">黑胡桃</button>
          <button type="button" class="sb-btn" data-qcard-style="tokyo">冬雨</button>
        </div>
        <div class="qcard-preview-wrap">
          <canvas id="qcardCanvas" width="1080" height="1350"></canvas>
        </div>
      </div>
      <div class="note-foot">
        <button type="button" class="sb-btn" id="qcardCopyText">复制摘录</button>
        <button type="button" class="sb-btn" id="qcardShare" aria-haspopup="dialog">分享</button>
        <button type="button" class="sb-btn primary" id="qcardDownload">保存图片</button>
      </div>
    </div>
  </div>

  <dialog id="readerShare" aria-labelledby="shareTitle" aria-describedby="shareSource">
    <div class="share-head">
      <h3 id="shareTitle">分享这一章</h3>
      <button type="button" class="modal-close" id="shareClose" aria-label="关闭分享" autofocus>×</button>
    </div>
    <p id="shareSource"></p>
    <blockquote id="shareQuote" hidden></blockquote>
    <div class="share-networks">
      <button type="button" data-share="moments" aria-controls="shareWechat" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="m12 2.5 4 9m4.2-4.25-6.1 8.1m6 1.6-10.1-1.2m2 5.75-4-9m-4.2 4.25 6.1-8.1m-6-1.6L14 8.25"/></svg>
        朋友圈
      </button>
      <a data-share="weibo" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 11c3-5-1-5-5-2 2.5-7-6-2-9 3-5 9 13 12 17 4 1-2 0-4-3-5Z"/><ellipse cx="10" cy="15" rx="4" ry="3"/><circle cx="9" cy="15.5" r=".7" fill="currentColor"/><path d="M17 3c3-.4 5 2.1 5 5M17 6c1.2-.1 2 1 2 2"/></svg>
        微博
      </a>
      <a data-share="x" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h5l13 18h-5L3 3Zm.5 18 6.9-7.9m3.1-3.2L20 3"/></svg>
        X（推特）
      </a>
    </div>
    <div class="share-tools">
      <button type="button" data-share="copy">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg><span>复制链接</span>
      </button>
      <button type="button" data-share="native" hidden>系统分享</button>
    </div>
    <textarea id="shareManual" rows="3" readonly hidden aria-label="手动复制"></textarea>
    <div id="shareStatus" role="status" aria-live="polite"></div>
    <div id="shareWechat" hidden>
      <canvas aria-label="微信扫码打开原文" role="img"></canvas>
      <div><p id="shareHint"></p><p id="shareHintExtra"></p></div>
    </div>
  </dialog>"""
