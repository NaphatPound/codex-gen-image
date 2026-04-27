import { getDb } from "./db";
import { publish } from "./event-bus";

export const STATUSES = [
  "creating_storyboard",
  "storyboard_ready",
  "creating_video",
  "video_ready",
  "editing_video",
  "complete",
  "error",
] as const;
export type Status = (typeof STATUSES)[number];

export type Storyboard = {
  id: string;
  title: string | null;
  prompt: string;
  enhancedPrompt: string | null;
  status: Status;
  errorMessage: string | null;
  savedFolder: string | null;
  videoPath: string | null;
  finalVideoPath: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Scene = {
  storyboardId: string;
  sceneIndex: number;
  title: string | null;
  description: string | null;
  imagePrompt: string;
  imagePath: string | null;
  imageUrl: string | null;
};

type StoryboardRow = {
  id: string;
  title: string | null;
  prompt: string;
  enhanced_prompt: string | null;
  status: Status;
  error_message: string | null;
  saved_folder: string | null;
  video_path: string | null;
  final_video_path: string | null;
  created_at: string;
  updated_at: string;
};

type SceneRow = {
  storyboard_id: string;
  scene_index: number;
  title: string | null;
  description: string | null;
  image_prompt: string;
  image_path: string | null;
  image_url: string | null;
};

function rowToStoryboard(r: StoryboardRow): Storyboard {
  return {
    id: r.id,
    title: r.title,
    prompt: r.prompt,
    enhancedPrompt: r.enhanced_prompt,
    status: r.status,
    errorMessage: r.error_message,
    savedFolder: r.saved_folder,
    videoPath: r.video_path,
    finalVideoPath: r.final_video_path,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function rowToScene(r: SceneRow): Scene {
  return {
    storyboardId: r.storyboard_id,
    sceneIndex: r.scene_index,
    title: r.title,
    description: r.description,
    imagePrompt: r.image_prompt,
    imagePath: r.image_path,
    imageUrl: r.image_url,
  };
}

const now = () => new Date().toISOString();

export function createStoryboard(input: {
  id: string;
  title: string | null;
  prompt: string;
  enhancedPrompt: string | null;
}): Storyboard {
  const db = getDb();
  const ts = now();
  db.prepare(
    `INSERT INTO storyboards (id, title, prompt, enhanced_prompt, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'creating_storyboard', ?, ?)`,
  ).run(input.id, input.title, input.prompt, input.enhancedPrompt, ts, ts);
  recordEvent(input.id, "storyboard.creating", { id: input.id });
  publish({ type: "storyboard.creating", storyboardId: input.id });
  return getStoryboard(input.id)!;
}

export function getStoryboard(id: string): Storyboard | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM storyboards WHERE id = ?`)
    .get(id) as StoryboardRow | undefined;
  return row ? rowToStoryboard(row) : null;
}

export function listStoryboards(filter?: {
  status?: Status;
  limit?: number;
}): Storyboard[] {
  const db = getDb();
  const limit = Math.min(Math.max(filter?.limit ?? 50, 1), 500);
  const rows = filter?.status
    ? (db
        .prepare(
          `SELECT * FROM storyboards WHERE status = ? ORDER BY datetime(updated_at) DESC LIMIT ?`,
        )
        .all(filter.status, limit) as StoryboardRow[])
    : (db
        .prepare(
          `SELECT * FROM storyboards ORDER BY datetime(updated_at) DESC LIMIT ?`,
        )
        .all(limit) as StoryboardRow[]);
  return rows.map(rowToStoryboard);
}

export function getScenes(storyboardId: string): Scene[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM scenes WHERE storyboard_id = ? ORDER BY scene_index ASC`,
    )
    .all(storyboardId) as SceneRow[];
  return rows.map(rowToScene);
}

export function upsertScene(s: Scene): void {
  const db = getDb();
  const ts = now();
  db.prepare(
    `INSERT INTO scenes (storyboard_id, scene_index, title, description, image_prompt, image_path, image_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (storyboard_id, scene_index) DO UPDATE SET
       title         = excluded.title,
       description   = excluded.description,
       image_prompt  = excluded.image_prompt,
       image_path    = COALESCE(excluded.image_path, scenes.image_path),
       image_url     = COALESCE(excluded.image_url, scenes.image_url),
       updated_at    = excluded.updated_at`,
  ).run(
    s.storyboardId,
    s.sceneIndex,
    s.title,
    s.description,
    s.imagePrompt,
    s.imagePath,
    s.imageUrl,
    ts,
    ts,
  );
  touchStoryboard(s.storyboardId);
}

export function setStatus(
  id: string,
  status: Status,
  extras?: { errorMessage?: string | null },
): Storyboard | null {
  const db = getDb();
  const ts = now();
  db.prepare(
    `UPDATE storyboards
     SET status = ?, error_message = ?, updated_at = ?
     WHERE id = ?`,
  ).run(status, extras?.errorMessage ?? null, ts, id);
  return getStoryboard(id);
}

export function setSavedFolder(id: string, folder: string): void {
  const db = getDb();
  db.prepare(
    `UPDATE storyboards SET saved_folder = ?, updated_at = ? WHERE id = ?`,
  ).run(folder, now(), id);
}

export function setVideoPath(id: string, videoPath: string): void {
  const db = getDb();
  db.prepare(
    `UPDATE storyboards SET video_path = ?, updated_at = ? WHERE id = ?`,
  ).run(videoPath, now(), id);
}

export function setFinalVideoPath(id: string, finalPath: string): void {
  const db = getDb();
  db.prepare(
    `UPDATE storyboards SET final_video_path = ?, updated_at = ? WHERE id = ?`,
  ).run(finalPath, now(), id);
}

export function recordEvent(
  storyboardId: string,
  eventType: string,
  payload: unknown,
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO events (storyboard_id, event_type, payload, created_at) VALUES (?, ?, ?, ?)`,
  ).run(storyboardId, eventType, JSON.stringify(payload ?? null), now());
}

function touchStoryboard(id: string) {
  const db = getDb();
  db.prepare(`UPDATE storyboards SET updated_at = ? WHERE id = ?`).run(
    now(),
    id,
  );
}
