"""Double-click to refresh and display the local report. Does not run in the background."""
from datetime import datetime
from html import escape
import sys
import webbrowser

from reading_log import PRIVATE, read_log, write_html


def main():
    PRIVATE.mkdir(parents=True, exist_ok=True)
    path = PRIVATE / "reading-log.html"
    warning = ""
    try:
        data = read_log()
    except Exception as exc:
        warning = "本次同步失败，以下为上次保存的记录。请检查网络和 Cloudflare 登录状态。"
        reason = str(exc) if isinstance(exc, RuntimeError) else type(exc).__name__
        with (PRIVATE / "sync-error.log").open("a", encoding="utf-8") as log:
            log.write(f"{datetime.now().isoformat(timespec='seconds')} {reason}\n")
        try:
            data = read_log(offline=True)
        except RuntimeError:
            path = PRIVATE / "sync-error.html"
            path.write_text('<meta charset="utf-8"><title>阅读日志</title><h2>暂时读不到日志</h2>'
                            '<p>请检查网络和 Cloudflare 登录状态后重试。</p><p>' + escape(reason) + '</p>',
                            encoding="utf-8")
            webbrowser.open(path.as_uri())
            return 1
    write_html(data, path, warning)
    webbrowser.open(path.as_uri())
    return int(bool(warning))


if __name__ == "__main__":
    sys.exit(main())
