import path from "node:path";
import { mkdirSync } from "node:fs";
import Database from "better-sqlite3";

type Globals = {
  __cgiDb?: Database.Database;
};

const g = globalThis as unknown as Globals;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS storyboards (
  id                TEXT PRIMARY KEY,
  title             TEXT,
  prompt            TEXT NOT NULL,
  enhanced_prompt   TEXT,
  status            TEXT NOT NULL,
  error_message     TEXT,
  saved_folder      TEXT,
  video_path        TEXT,
  final_video_path  TEXT,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scenes (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  storyboard_id   TEXT NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
  scene_index     INTEGER NOT NULL,
  title           TEXT,
  description     TEXT,
  image_prompt    TEXT NOT NULL,
  image_path      TEXT,
  image_url       TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  UNIQUE (storyboard_id, scene_index)
);

CREATE TABLE IF NOT EXISTS events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  storyboard_id TEXT NOT NULL,
  event_type    TEXT NOT NULL,
  payload       TEXT,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_storyboards_status ON storyboards(status);
CREATE INDEX IF NOT EXISTS idx_scenes_storyboard ON scenes(storyboard_id);
CREATE INDEX IF NOT EXISTS idx_events_storyboard ON events(storyboard_id, id);
`;

export function getDb(): Database.Database {
  if (g.__cgiDb) return g.__cgiDb;

  const dataDir = path.join(process.cwd(), "data");
  mkdirSync(dataDir, { recursive: true });

  const db = new Database(path.join(dataDir, "storyboard.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);

  g.__cgiDb = db;
  return db;
}
