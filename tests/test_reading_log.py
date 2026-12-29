"""Local report tests. No authentication, uploads, external requests or real reader data."""
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main, mock
import importlib.machinery
import importlib.util
import sqlite3
import sys

TOOLS = Path(__file__).resolve().parents[1] / "tools"
sys.path.insert(0, str(TOOLS))
import reading_log as log


class LogTests(TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.executescript(log.SCHEMA)
        self.addCleanup(self.db.close)
        self.now = int(datetime(2026, 12, 30, 0, 1, tzinfo=log.ZONE).timestamp())

    def batch(self, seconds=37):
        start = self.now - 39
        timed = {"visit": "private_visit", "page": "ep01", "started_at": start,
                 "last_at": self.now, "seconds": seconds, "active": 1, "finished": 0}
        older = dict(timed, visit="old:private_old", page="b2_ep01", started_at=start-180,
                     last_at=start-100, active=0, seconds=0, finished=1)
        return ([timed, older], [{"minute": start-start % 60, "peak": 3}],
                [{"checked": self.now, "online": 2, "uv": 9}])

    def test_retry_dates_and_anonymous_snapshot(self):
        log.sync(self.db, lambda sql: self.batch())
        log.sync(self.db, lambda sql: self.batch(39))
        all_rows = log.report(self.db)
        self.assertEqual([row["seconds"] for row in all_rows["visits"]], [39, None])
        self.assertNotIn("private_visit", str(all_rows))
        self.assertEqual(log.report(self.db, "2026-12-30")["visits"][0]["peak"], 3)
        old = log.report(self.db, "2026-12-29")
        self.assertEqual(len(old["visits"]), 1)
        self.assertTrue(old["visits"][0]["finished"])
        self.assertFalse(old["visits"][0]["online"])
        self.assertEqual(log.report(self.db, "2026-12-28")["visits"], [])

    def test_partial_sync_rolls_back(self):
        log.sync(self.db, lambda sql: self.batch())
        visits, _, live = self.batch(39)
        with self.assertRaises(sqlite3.ProgrammingError):
            log.sync(self.db, lambda sql: (visits, [{"minute": 10}], live))
        self.assertEqual(log.report(self.db)["visits"][0]["seconds"], 37)

    def test_html_does_not_expose_ids_or_allow_markup(self):
        log.sync(self.db, lambda sql: self.batch())
        with TemporaryDirectory() as temp:
            dest = Path(temp) / "log.html"
            log.write_html(log.report(self.db), dest, "</script><script>alert(1)")
            content = dest.read_text(encoding="utf-8")
            self.assertNotIn("private_visit", content)
            self.assertNotIn("private_old", content)
            self.assertNotIn("</script><script>", content)
            self.assertNotIn("/*__PRIVATE_DATA__*/", content)
            self.assertIn("default-src 'none'", content)

    def test_launcher_without_opening_a_window(self):
        loader = importlib.machinery.SourceFileLoader("log_window", str(TOOLS / "查看阅读日志.pyw"))
        module = importlib.util.module_from_spec(importlib.util.spec_from_loader(loader.name, loader))
        loader.exec_module(module)
        log.sync(self.db, lambda sql: self.batch())
        data = log.report(self.db)
        with TemporaryDirectory() as temp, mock.patch.object(module.webbrowser, "open") as opener:
            module.PRIVATE = Path(temp)
            module.read_log = mock.Mock(side_effect=[data, RuntimeError("offline"), data])
            self.assertEqual(module.main(), 0)
            path = module.PRIVATE / "reading-log.html"
            opener.assert_called_once_with(path.as_uri())
            self.assertEqual(module.main(), 1)
            self.assertIn("本次同步失败", path.read_text(encoding="utf-8"))
            self.assertTrue((module.PRIVATE / "sync-error.log").is_file())


if __name__ == "__main__":
    main()
