-- All times are Unix seconds. Only aggregate counters survive log expiration.
CREATE TABLE IF NOT EXISTS page_totals (
  page TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  finishes INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS reading_visits (
  visit TEXT PRIMARY KEY,
  page TEXT NOT NULL,
  reader TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  seconds INTEGER NOT NULL,
  active INTEGER NOT NULL,
  hit INTEGER NOT NULL,
  finished INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS reading_recent ON reading_visits(last_at);
CREATE INDEX IF NOT EXISTS reading_start ON reading_visits(started_at);

CREATE TABLE IF NOT EXISTS online_minutes (
  minute INTEGER PRIMARY KEY,
  peak INTEGER NOT NULL
);

-- Run in the same transaction as the visit UPSERT. A retry or a late finish
-- can never increment an already acknowledged counter a second time.
CREATE TRIGGER IF NOT EXISTS reading_first AFTER INSERT ON reading_visits
WHEN NEW.hit OR NEW.finished
BEGIN
  INSERT INTO page_totals(page, views, finishes)
    VALUES (NEW.page, NEW.hit, NEW.finished), ('__site__', NEW.hit, NEW.finished)
  ON CONFLICT(page) DO UPDATE SET
    views = views + excluded.views, finishes = finishes + excluded.finishes;
END;

CREATE TRIGGER IF NOT EXISTS reading_progress AFTER UPDATE ON reading_visits
WHEN NEW.hit > OLD.hit OR NEW.finished > OLD.finished
BEGIN
  INSERT INTO page_totals(page, views, finishes)
    VALUES (NEW.page, NEW.hit - OLD.hit, NEW.finished - OLD.finished),
           ('__site__', NEW.hit - OLD.hit, NEW.finished - OLD.finished)
  ON CONFLICT(page) DO UPDATE SET
    views = views + excluded.views, finishes = finishes + excluded.finishes;
END;
