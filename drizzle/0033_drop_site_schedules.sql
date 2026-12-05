-- contract: hand-run; Carrel holds scheduled posts (Dustin, 2026-12-05), so nothing reads or writes these. All empty on 2026-12-05.
DROP INDEX IF EXISTS scheduled_updates_due;
DROP TABLE IF EXISTS scheduled_updates;
ALTER TABLE posts DROP COLUMN publish_at;
ALTER TABLE posts DROP COLUMN schedule_change_id;
